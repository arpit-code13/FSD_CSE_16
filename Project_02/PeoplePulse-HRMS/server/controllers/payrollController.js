const mongoose = require('mongoose');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPage, meta } = require('../utils/pagination');
const { notify, notifyMany } = require('../utils/notify');
const { scopedEmployeeIds } = require('../utils/scope');
const { ACTIVE_STATUSES } = require('../utils/constants');
const { currentYM, MONTHS } = require('../utils/time');
const { compute } = require('../services/payrollService');
const { streamSlip } = require('../services/pdfService');

const populatePay = (q) => q.populate({ path: 'employee', select: 'employeeId designation user department', populate: [{ path: 'user', select: 'name email' }, { path: 'department', select: 'name' }] });
const isOwner = (req, p) => req.employee && String(p.employee._id || p.employee) === String(req.employee._id);

// ADMIN: payroll list + totals for the filtered set.
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const { month, year, status, department, employee, search } = req.query;
  const ids = await scopedEmployeeIds(req, { department, employee, search });
  const filter = {};
  if (ids) filter.employee = { $in: ids };
  if (month) filter.month = Number(month);
  if (year) filter.year = Number(year);
  if (status) filter.status = status;
  const totalsMatch = ids ? { ...filter, employee: { $in: ids.map((i) => new mongoose.Types.ObjectId(i)) } } : filter;
  const [rows, total, agg] = await Promise.all([
    populatePay(Payroll.find(filter)).sort({ year: -1, month: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Payroll.countDocuments(filter),
    Payroll.aggregate([{ $match: totalsMatch }, { $group: { _id: '$status', count: { $sum: 1 }, gross: { $sum: '$gross' }, net: { $sum: '$net' } } }]),
  ]);
  const totals = { count: 0, gross: 0, net: 0, paidCount: 0, paidAmount: 0, pendingCount: 0, pendingAmount: 0 };
  agg.forEach((a) => {
    totals.count += a.count; totals.gross += a.gross; totals.net += a.net;
    if (a._id === 'Paid') { totals.paidCount = a.count; totals.paidAmount = a.net; } else { totals.pendingCount = a.count; totals.pendingAmount = a.net; }
  });
  res.json({ success: true, data: rows, totals, pagination: meta(page, limit, total) });
});

exports.my = asyncHandler(async (req, res) => {
  if (!req.employee) throw new ApiError(400, 'No employee profile is linked to this account');
  const rows = await populatePay(Payroll.find({ employee: req.employee._id })).sort({ year: -1, month: -1 }).limit(60).lean();
  res.json({ success: true, data: rows });
});

// ADMIN: generate payroll for a month from each employee's salary structure. Skips duplicates.
exports.generate = asyncHandler(async (req, res) => {
  const month = Number(req.body.month); const year = Number(req.body.year);
  const cur = currentYM();
  if (year * 12 + month > cur.year * 12 + cur.month) throw new ApiError(400, 'Payroll cannot be generated for a future month');
  const filter = { status: { $in: ACTIVE_STATUSES } };
  if (Array.isArray(req.body.employeeIds) && req.body.employeeIds.length) filter._id = { $in: req.body.employeeIds };
  const emps = await Employee.find(filter).populate('user', 'name').lean();
  const existing = new Set((await Payroll.find({ month, year, employee: { $in: emps.map((e) => e._id) } }).distinct('employee')).map(String));
  const skipped = []; const docs = [];
  emps.forEach((e) => {
    const label = `${e.user?.name} (${e.employeeId})`;
    if (existing.has(String(e._id))) return skipped.push({ employee: label, reason: 'Payroll already exists for this period' });
    if (!e.salary || !(e.salary.basic > 0)) return skipped.push({ employee: label, reason: 'No basic salary defined' });
    const calc = compute(e.salary);
    if (calc.net < 0) return skipped.push({ employee: label, reason: 'Deductions exceed gross salary' });
    docs.push({ employee: e._id, month, year, ...calc, generatedBy: req.user._id });
  });
  let created = [];
  if (docs.length) {
    try { created = await Payroll.insertMany(docs, { ordered: false }); }
    catch (e) { created = e.insertedDocs || []; if (e.code !== 11000 && !e.writeErrors) throw e; }
  }
  const byEmp = new Map(emps.map((e) => [String(e._id), e]));
  notifyMany(created.map((p) => byEmp.get(String(p.employee))?.user?._id), 'Payroll generated', `Your salary for ${MONTHS[month - 1]} ${year} has been generated. View your salary slip.`, 'PAYROLL', '/my-payroll');
  res.status(201).json({ success: true, message: `${created.length} payroll record(s) generated`, data: { created: created.length, skipped } });
});

// ADMIN: edit a Pending record's amounts, or mark it Paid. Paid records are locked.
exports.update = asyncHandler(async (req, res) => {
  const p = await Payroll.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Payroll record not found');
  if (p.status === 'Paid') throw new ApiError(409, 'Paid payroll records cannot be modified');
  ['basic', 'hra', 'allowances', 'bonus', 'deductions'].forEach((k) => { if (req.body[k] !== undefined) p[k] = Number(req.body[k]); });
  if (req.body.remarks !== undefined) p.remarks = req.body.remarks;
  Object.assign(p, compute(p));
  if (p.net < 0) throw new ApiError(400, 'Deductions cannot exceed gross salary');
  if (req.body.status === 'Paid') { p.status = 'Paid'; p.paidOn = new Date(); }
  await p.save();
  const emp = await Employee.findById(p.employee).select('user');
  if (req.body.status === 'Paid') notify(emp.user, 'Salary paid', `Your salary for ${MONTHS[p.month - 1]} ${p.year} has been marked as paid.`, 'PAYROLL', '/my-payroll');
  res.json({ success: true, message: req.body.status === 'Paid' ? 'Marked as paid' : 'Payroll updated', data: await populatePay(Payroll.findById(p._id)).lean() });
});

async function loadForAccess(req) {
  const p = await populatePay(Payroll.findById(req.params.id));
  if (!p) throw new ApiError(404, 'Payroll record not found');
  if (req.user.role !== 'ADMIN' && !isOwner(req, p)) throw new ApiError(403, 'You do not have access to this payroll record');
  return p;
}

exports.getOne = asyncHandler(async (req, res) => res.json({ success: true, data: (await loadForAccess(req)).toObject() }));
exports.slip = asyncHandler(async (req, res) => streamSlip(res, await loadForAccess(req)));
