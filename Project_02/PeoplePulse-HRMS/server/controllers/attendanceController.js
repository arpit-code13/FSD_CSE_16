const config = require('../config');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { getPage, meta } = require('../utils/pagination');
const { round2 } = require('../utils/money');
const { trackedFilter } = require('../utils/scope');
const { todayStr, minutesOfDay, toMinutes, isDateStr, isWeekend, monthRange, currentYM } = require('../utils/time');
const { summarize, displayStatus } = require('../services/attendanceService');
const User = require('../models/User');

const MAX_OPEN_HOURS = 20; // a check-in older than this can no longer be closed by the employee
const requireEmp = (req) => { if (!req.employee) throw new ApiError(400, 'No employee profile is linked to this account'); return req.employee; };

// Today's record, or an unfinished (overnight) record that is still within MAX_OPEN_HOURS.
async function currentRecord(emp) {
  const today = await Attendance.findOne({ employee: emp._id, date: todayStr() });
  if (today) return today;
  const open = await Attendance.findOne({ employee: emp._id, checkOut: null }).sort('-checkIn');
  return open && Date.now() - open.checkIn.getTime() < MAX_OPEN_HOURS * 3600e3 ? open : null;
}

exports.checkIn = asyncHandler(async (req, res) => {
  const emp = requireEmp(req);
  const now = new Date(); const date = todayStr();
  if (await Attendance.exists({ employee: emp._id, date })) throw new ApiError(409, 'You have already checked in today');
  const open = await Attendance.findOne({ employee: emp._id, checkOut: null }).sort('-checkIn');
  if (open && now - open.checkIn < MAX_OPEN_HOURS * 3600e3) throw new ApiError(409, `You have an active check-in from ${open.date}. Please check out first.`);
  const isLate = minutesOfDay(now) > toMinutes(config.officeStart) + config.lateGraceMinutes;
  let rec;
  try { rec = await Attendance.create({ employee: emp._id, date, checkIn: now, isLate }); }
  catch (e) { if (e.code === 11000) throw new ApiError(409, 'You have already checked in today'); throw e; }
  res.status(201).json({ success: true, message: isLate ? 'Checked in (marked late)' : 'Checked in successfully', data: rec });
});

exports.checkOut = asyncHandler(async (req, res) => {
  const emp = requireEmp(req);
  const open = await Attendance.findOne({ employee: emp._id, checkOut: null }).sort('-checkIn');
  if (!open) throw new ApiError(400, 'You have not checked in, or you have already checked out');
  const now = new Date();
  if (now - open.checkIn > MAX_OPEN_HOURS * 3600e3) throw new ApiError(400, 'Your last check-in is too old to check out. Please contact HR to correct it.');
  open.checkOut = now;
  open.workingHours = round2((now - open.checkIn) / 3600e3);
  if (open.workingHours < config.halfDayHours) open.status = 'Half Day';
  await open.save();
  res.json({ success: true, message: 'Checked out successfully', data: open });
});

exports.today = asyncHandler(async (req, res) => {
  const emp = requireEmp(req);
  res.json({ success: true, data: await currentRecord(emp), config: { officeStart: config.officeStart, graceMinutes: config.lateGraceMinutes, timezone: config.timezone } });
});

function monthParams(q) {
  const cur = currentYM();
  const month = Math.min(Math.max(parseInt(q.month, 10) || cur.month, 1), 12);
  const year = parseInt(q.year, 10) || cur.year;
  return { month, year, ...monthRange(year, month) };
}

exports.my = asyncHandler(async (req, res) => {
  const emp = requireEmp(req);
  const { month, year, start, end } = monthParams(req.query);
  const [records, leaves] = await Promise.all([
    Attendance.find({ employee: emp._id, date: { $gte: start, $lte: end } }).sort('-date').lean(),
    Leave.find({ employee: emp._id, status: 'Approved', startDate: { $lte: end }, endDate: { $gte: start } }).lean(),
  ]);
  res.json({ success: true, data: records.map((r) => ({ ...r, display: displayStatus(r) })), summary: summarize(records, leaves, start, end), period: { month, year } });
});

// Daily overview of every tracked employee (Present / Late / Half Day / On Leave / Absent) for one date.
exports.daily = asyncHandler(async (req, res) => {
  const date = isDateStr(req.query.date) ? req.query.date : todayStr();
  const { department, search, status } = req.query;
  const { page, limit, skip } = getPage(req.query);
  const filter = await trackedFilter(req, department ? { department } : {});
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const uids = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$or = [{ user: { $in: uids } }, { employeeId: rx }];
  }
  const emps = await Employee.find(filter).populate('user', 'name email').populate('department', 'name').sort('employeeId').lean();
  const ids = emps.map((e) => e._id);
  const [recs, onLeave] = await Promise.all([
    Attendance.find({ date, employee: { $in: ids } }).lean(),
    Leave.find({ status: 'Approved', employee: { $in: ids }, startDate: { $lte: date }, endDate: { $gte: date } }).distinct('employee'),
  ]);
  const recMap = new Map(recs.map((r) => [String(r.employee), r]));
  const leaveSet = new Set(onLeave.map(String));
  const today = todayStr();
  const rows = emps.map((e) => {
    const r = recMap.get(String(e._id));
    let st;
    if (r) st = displayStatus(r);
    else if (leaveSet.has(String(e._id))) st = 'On Leave';
    else if (isWeekend(date)) st = 'Weekend';
    else if (date > today) st = 'Upcoming';
    else st = 'Absent';
    return { employee: { _id: e._id, employeeId: e.employeeId, name: e.user?.name, email: e.user?.email, designation: e.designation, avatar: e.avatar, department: e.department?.name }, status: st, checkIn: r?.checkIn || null, checkOut: r?.checkOut || null, workingHours: r?.workingHours || 0, isLate: !!r?.isLate };
  });
  const counts = { total: rows.length, present: 0, late: 0, halfDay: 0, onLeave: 0, absent: 0 };
  rows.forEach((r) => {
    if (r.status === 'Present') counts.present += 1; else if (r.status === 'Late') counts.late += 1;
    else if (r.status === 'Half Day') counts.halfDay += 1; else if (r.status === 'On Leave') counts.onLeave += 1; else if (r.status === 'Absent') counts.absent += 1;
  });
  const filtered = status ? rows.filter((r) => r.status === status) : rows;
  res.json({ success: true, date, counts, data: filtered.slice(skip, skip + limit), pagination: meta(page, limit, filtered.length) });
});

// Raw attendance records with filters (employee, department, date range, late).
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const { employee, department, from, to, late } = req.query;
  const tracked = await trackedFilter(req, department ? { department } : {});
  let ids = (await Employee.find(tracked).distinct('_id')).map(String);
  if (employee) ids = ids.filter((i) => i === String(employee));
  const filter = { employee: { $in: ids } };
  if (isDateStr(from) || isDateStr(to)) filter.date = { ...(isDateStr(from) && { $gte: from }), ...(isDateStr(to) && { $lte: to }) };
  if (late === 'true') filter.isLate = true;
  const [rows, total] = await Promise.all([
    Attendance.find(filter).populate({ path: 'employee', select: 'employeeId designation user department', populate: [{ path: 'user', select: 'name' }, { path: 'department', select: 'name' }] }).sort({ date: -1, checkIn: -1 }).skip(skip).limit(limit).lean(),
    Attendance.countDocuments(filter),
  ]);
  res.json({ success: true, data: rows.map((r) => ({ ...r, display: displayStatus(r) })), pagination: meta(page, limit, total) });
});

// Monthly report: one row per tracked employee.
exports.reports = asyncHandler(async (req, res) => {
  const { month, year, start, end } = monthParams(req.query);
  const emps = await Employee.find(await trackedFilter(req, req.query.department ? { department: req.query.department } : {})).populate('user', 'name').populate('department', 'name').sort('employeeId').lean();
  const ids = emps.map((e) => e._id);
  const [recs, leaves] = await Promise.all([
    Attendance.find({ employee: { $in: ids }, date: { $gte: start, $lte: end } }).lean(),
    Leave.find({ employee: { $in: ids }, status: 'Approved', startDate: { $lte: end }, endDate: { $gte: start } }).lean(),
  ]);
  const group = (arr) => arr.reduce((m, x) => { const k = String(x.employee); (m[k] = m[k] || []).push(x); return m; }, {});
  const rg = group(recs); const lg = group(leaves);
  const data = emps.map((e) => {
    const s = summarize(rg[String(e._id)] || [], lg[String(e._id)] || [], start, end);
    const expected = s.attendedDays + s.absent;
    return { employee: { _id: e._id, employeeId: e.employeeId, name: e.user?.name, department: e.department?.name }, ...s, attendancePct: expected ? Math.round((s.attendedDays / expected) * 100) : 0 };
  });
  res.json({ success: true, data, period: { month, year, start, end } });
});
