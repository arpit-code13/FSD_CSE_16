const config = require('../config');
const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPage, meta } = require('../utils/pagination');
const { notify, notifyMany } = require('../utils/notify');
const { scopedEmployeeIds } = require('../utils/scope');
const { LEAVE_KEY } = require('../utils/constants');
const { todayStr, isDateStr, weekdaysBetween } = require('../utils/time');

const populateLeave = (q) =>
  q.populate({ path: 'employee', select: 'employeeId user department designation manager', populate: [{ path: 'user', select: 'name email' }, { path: 'department', select: 'name' }] })
    .populate('reviewedBy', 'name');

// Employee applies for leave. Validates dates, overlap and balance.
exports.apply = asyncHandler(async (req, res) => {
  const emp = req.employee;
  if (!emp) throw new ApiError(400, 'No employee profile is linked to this account');
  const { leaveType, startDate, endDate, reason } = req.body;
  if (!isDateStr(startDate) || !isDateStr(endDate)) throw new ApiError(400, 'Start and end dates are required');
  if (endDate < startDate) throw new ApiError(400, 'End date cannot be before start date');
  if (!config.allowPastLeave && startDate < todayStr()) throw new ApiError(400, 'Leave cannot be applied for past dates');
  const days = weekdaysBetween(startDate, endDate);
  if (days < 1) throw new ApiError(400, 'The selected range has no working days (weekends are excluded)');
  if (days > 60) throw new ApiError(400, 'A single request cannot exceed 60 working days');

  const overlap = await Leave.findOne({ employee: emp._id, status: { $in: ['Pending', 'Approved'] }, startDate: { $lte: endDate }, endDate: { $gte: startDate } });
  if (overlap) throw new ApiError(409, `You already have a ${overlap.status.toLowerCase()} leave from ${overlap.startDate} to ${overlap.endDate} that overlaps these dates`);

  const pendingAgg = await Leave.aggregate([{ $match: { employee: emp._id, leaveType, status: 'Pending' } }, { $group: { _id: null, d: { $sum: '$days' } } }]);
  const pending = pendingAgg[0]?.d || 0;
  const available = emp.leaveBalance[LEAVE_KEY[leaveType]];
  if (days + pending > available) throw new ApiError(400, `Insufficient ${leaveType} leave balance (available ${available}, already pending ${pending}, requested ${days})`);

  const leave = await Leave.create({ employee: emp._id, leaveType, startDate, endDate, days, reason, history: [{ action: 'Applied', by: req.user._id, remarks: reason }] });

  const admins = await User.find({ role: 'ADMIN', isActive: true }).distinct('_id');
  const mgr = emp.manager ? await Employee.findById(emp.manager).select('user') : null;
  notifyMany([...admins, mgr?.user], 'New leave request', `${req.user.name} applied for ${days} day(s) of ${leaveType} leave (${startDate} to ${endDate}).`, 'LEAVE', req.user.role === 'EMPLOYEE' ? '/leaves' : '/leaves');
  res.status(201).json({ success: true, message: 'Leave request submitted', data: leave });
});

exports.my = asyncHandler(async (req, res) => {
  const emp = req.employee;
  if (!emp) throw new ApiError(400, 'No employee profile is linked to this account');
  const filter = { employee: emp._id };
  if (req.query.status) filter.status = req.query.status;
  const leaves = await populateLeave(Leave.find(filter)).sort({ createdAt: -1 }).limit(200).lean();
  const year = todayStr().slice(0, 4);
  const sum = (arr, key) => arr.reduce((m, l) => ({ ...m, [key(l)]: (m[key(l)] || 0) + l.days }), { casual: 0, sick: 0, earned: 0 });
  const used = sum(leaves.filter((l) => l.status === 'Approved' && l.startDate.startsWith(year)), (l) => LEAVE_KEY[l.leaveType]);
  const pending = sum(leaves.filter((l) => l.status === 'Pending'), (l) => LEAVE_KEY[l.leaveType]);
  res.json({ success: true, data: leaves, balance: emp.leaveBalance, used, pending });
});

// ADMIN sees all requests, MANAGER sees only their team's.
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const { status, leaveType, department, employee, search } = req.query;
  const ids = await scopedEmployeeIds(req, { department, employee, search });
  const filter = {};
  if (ids) filter.employee = { $in: ids };
  if (status) filter.status = status;
  if (leaveType) filter.leaveType = leaveType;
  const [rows, total] = await Promise.all([
    populateLeave(Leave.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Leave.countDocuments(filter),
  ]);
  res.json({ success: true, data: rows, pagination: meta(page, limit, total) });
});

exports.stats = asyncHandler(async (req, res) => {
  const ids = await scopedEmployeeIds(req);
  const match = ids ? { employee: { $in: ids.map((i) => new (require('mongoose').Types.ObjectId)(i)) } } : {};
  const year = todayStr().slice(0, 4);
  const [byStatus, byType] = await Promise.all([
    Leave.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Leave.aggregate([{ $match: { ...match, status: 'Approved', startDate: { $regex: `^${year}` } } }, { $group: { _id: '$leaveType', days: { $sum: '$days' } } }]),
  ]);
  const status = { Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0 };
  byStatus.forEach((s) => { status[s._id] = s.count; });
  res.json({ success: true, data: { status, byType: byType.map((t) => ({ name: t._id, value: t.days })) } });
});

// Approve / reject. Balance is deducted ONLY on approval, atomically, and only once.
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, remarks = '' } = req.body;
  const leave = await Leave.findById(req.params.id);
  if (!leave) throw new ApiError(404, 'Leave request not found');
  if (leave.status !== 'Pending') throw new ApiError(409, `This request is already ${leave.status.toLowerCase()}`);
  const target = await Employee.findById(leave.employee);
  if (req.user.role === 'MANAGER' && String(target.manager) !== String(req.employee?._id)) throw new ApiError(403, 'You can only review leave requests from your own team');
  if (String(target._id) === String(req.employee?._id)) throw new ApiError(403, 'You cannot review your own leave request');

  const approving = status === 'Approved';
  const claimed = await Leave.findOneAndUpdate(
    { _id: leave._id, status: 'Pending' },
    { status, remarks, reviewedBy: req.user._id, reviewedAt: new Date(), balanceDeducted: approving, $push: { history: { action: status, by: req.user._id, remarks } } },
    { new: true }
  );
  if (!claimed) throw new ApiError(409, 'This request was already processed by someone else');

  if (approving) {
    const key = `leaveBalance.${LEAVE_KEY[leave.leaveType]}`;
    const upd = await Employee.findOneAndUpdate({ _id: target._id, [key]: { $gte: leave.days } }, { $inc: { [key]: -leave.days } });
    if (!upd) {
      await Leave.updateOne({ _id: leave._id }, { status: 'Pending', remarks: '', reviewedBy: null, reviewedAt: null, balanceDeducted: false, $pop: { history: 1 } });
      throw new ApiError(400, `Cannot approve: employee has insufficient ${leave.leaveType} leave balance`);
    }
  }
  notify(target.user, `Leave ${status.toLowerCase()}`, `Your ${leave.leaveType} leave (${leave.startDate} to ${leave.endDate}) was ${status.toLowerCase()} by ${req.user.name}.${remarks ? ` Remarks: ${remarks}` : ''}`, 'LEAVE', '/leave/history');
  res.json({ success: true, message: `Leave ${status.toLowerCase()}`, data: await populateLeave(Leave.findById(leave._id)).lean() });
});

// Employee cancels own request. Pending: simply cancelled. Approved (not started): cancelled and balance restored once.
exports.cancel = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) throw new ApiError(404, 'Leave request not found');
  if (!req.employee || String(leave.employee) !== String(req.employee._id)) throw new ApiError(403, 'You can only cancel your own leave requests');
  const entry = { action: 'Cancelled', by: req.user._id, remarks: req.body?.remarks || 'Cancelled by employee' };
  let claimed;
  if (leave.status === 'Pending') {
    claimed = await Leave.findOneAndUpdate({ _id: leave._id, status: 'Pending' }, { status: 'Cancelled', $push: { history: entry } }, { new: true });
  } else if (leave.status === 'Approved') {
    if (leave.startDate <= todayStr()) throw new ApiError(400, 'Approved leave that has already started cannot be cancelled');
    claimed = await Leave.findOneAndUpdate({ _id: leave._id, status: 'Approved', balanceDeducted: true }, { status: 'Cancelled', balanceDeducted: false, $push: { history: entry } }, { new: true });
    if (claimed) await Employee.updateOne({ _id: leave.employee }, { $inc: { [`leaveBalance.${LEAVE_KEY[leave.leaveType]}`]: leave.days } });
  } else throw new ApiError(400, `A ${leave.status.toLowerCase()} request cannot be cancelled`);
  if (!claimed) throw new ApiError(409, 'This request was already updated. Refresh and try again.');
  if (leave.status === 'Approved' && leave.reviewedBy) notify(leave.reviewedBy, 'Approved leave cancelled', `${req.user.name} cancelled an approved ${leave.leaveType} leave (${leave.startDate} to ${leave.endDate}).`, 'LEAVE', '/leaves');
  res.json({ success: true, message: 'Leave request cancelled', data: claimed });
});

// ADMIN: set an employee's leave balances.
exports.setBalance = asyncHandler(async (req, res) => {
  const emp = await Employee.findById(req.params.employeeId);
  if (!emp) throw new ApiError(404, 'Employee not found');
  ['casual', 'sick', 'earned'].forEach((k) => { if (req.body[k] !== undefined) emp.leaveBalance[k] = Number(req.body[k]); });
  await emp.save();
  notify(emp.user, 'Leave balance updated', 'HR updated your leave balance. Check My Leave Balance for details.', 'LEAVE', '/leave/balance');
  res.json({ success: true, message: 'Leave balance updated', data: emp.leaveBalance });
});
