const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ACTIVE_STATUSES } = require('../utils/constants');
const { trackedFilter } = require('../utils/scope');
const { round2 } = require('../utils/money');
const { todayStr, isWeekend, eachWeekday, addDays, lastMonths, currentYM, MONTHS, monthRange } = require('../utils/time');
const { summarize } = require('../services/attendanceService');

const leavePop = (q) => q.populate({ path: 'employee', select: 'employeeId user department', populate: [{ path: 'user', select: 'name' }, { path: 'department', select: 'name' }] });
const dayLabel = (d) => { const dt = new Date(`${d}T00:00:00Z`); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getUTCDay()]} ${dt.getUTCDate()}`; };

// ---------- ADMIN ----------
exports.admin = asyncHandler(async (req, res) => {
  const today = todayStr();
  const months = lastMonths(6);
  const { year, month } = currentYM();
  const tracked = await Employee.find(await trackedFilter(req)).distinct('_id');

  const [totalEmployees, activeEmployees, totalDepartments, presentToday, onLeaveIds, pendingLeaves, payAgg, attAgg, payTrend, deptList, deptCounts, statusAgg, recentEmployees, recentLeaves] = await Promise.all([
    Employee.countDocuments({ status: { $ne: 'Terminated' } }),
    Employee.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    Department.countDocuments(),
    Attendance.countDocuments({ date: today, employee: { $in: tracked } }),
    Leave.find({ status: 'Approved', employee: { $in: tracked }, startDate: { $lte: today }, endDate: { $gte: today } }).distinct('employee'),
    Leave.countDocuments({ status: 'Pending' }),
    Payroll.aggregate([{ $match: { month, year } }, { $group: { _id: '$status', count: { $sum: 1 }, gross: { $sum: '$gross' }, net: { $sum: '$net' } } }]),
    Attendance.aggregate([{ $match: { date: { $gte: `${months[0].key}-01` } } }, { $group: { _id: { $substr: ['$date', 0, 7] }, present: { $sum: 1 }, late: { $sum: { $cond: ['$isLate', 1, 0] } } } }]),
    Payroll.aggregate([{ $group: { _id: { y: '$year', m: '$month' }, net: { $sum: '$net' } } }]),
    Department.find().select('name').lean(),
    Employee.aggregate([{ $match: { status: { $ne: 'Terminated' } } }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
    Employee.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Employee.find().populate('user', 'name').populate('department', 'name').sort({ createdAt: -1 }).limit(5).lean(),
    leavePop(Leave.find().sort({ createdAt: -1 }).limit(5)).lean(),
  ]);

  const payroll = { month, year, monthLabel: MONTHS[month - 1], count: 0, paidCount: 0, pendingCount: 0, gross: 0, net: 0, paidAmount: 0, pendingAmount: 0 };
  payAgg.forEach((a) => {
    payroll.count += a.count; payroll.gross += a.gross; payroll.net += a.net;
    if (a._id === 'Paid') { payroll.paidCount = a.count; payroll.paidAmount = a.net; } else { payroll.pendingCount = a.count; payroll.pendingAmount = a.net; }
  });
  const attMap = new Map(attAgg.map((a) => [a._id, a]));
  const payMap = new Map(payTrend.map((p) => [`${p._id.y}-${String(p._id.m).padStart(2, '0')}`, p.net]));
  const cMap = new Map(deptCounts.map((c) => [String(c._id), c.count]));
  const unassigned = cMap.get('null') || cMap.get('undefined') || 0;
  const departmentDistribution = deptList.map((d) => ({ name: d.name, value: cMap.get(String(d._id)) || 0 }));
  if (unassigned) departmentDistribution.push({ name: 'Unassigned', value: unassigned });

  const absentToday = isWeekend(today) ? 0 : Math.max(tracked.length - presentToday - onLeaveIds.length, 0);
  res.json({
    success: true,
    data: {
      stats: { totalEmployees, activeEmployees, totalDepartments, presentToday, absentToday, onLeaveToday: onLeaveIds.length, pendingLeaves, trackedEmployees: tracked.length },
      payroll,
      attendanceTrend: months.map((m) => ({ month: m.label, present: attMap.get(m.key)?.present || 0, late: attMap.get(m.key)?.late || 0 })),
      payrollTrend: months.map((m) => ({ month: m.label, net: round2(payMap.get(m.key) || 0) })),
      departmentDistribution,
      statusDistribution: statusAgg.map((s) => ({ name: s._id, value: s.count })),
      recentEmployees: recentEmployees.map((e) => ({ _id: e._id, employeeId: e.employeeId, name: e.user?.name, designation: e.designation, department: e.department?.name, status: e.status, avatar: e.avatar, joiningDate: e.joiningDate })),
      recentLeaves,
    },
  });
});

exports.analytics = asyncHandler(async (req, res) => {
  const months = lastMonths(6);
  const year = todayStr().slice(0, 4);
  const lastPay = await Payroll.findOne().sort({ year: -1, month: -1 }).select('month year').lean();
  const [hires, leaveByType, payrollByDept, attAgg, payTrend] = await Promise.all([
    Employee.aggregate([{ $match: { joiningDate: { $gte: new Date(Date.now() - 365 * 864e5) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$joiningDate' } }, count: { $sum: 1 } } }]),
    Leave.aggregate([{ $match: { status: 'Approved', startDate: { $regex: `^${year}` } } }, { $group: { _id: '$leaveType', days: { $sum: '$days' } } }]),
    lastPay ? Payroll.aggregate([
      { $match: { month: lastPay.month, year: lastPay.year } },
      { $lookup: { from: 'employees', localField: 'employee', foreignField: '_id', as: 'e' } }, { $unwind: '$e' },
      { $group: { _id: '$e.department', net: { $sum: '$net' } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'd' } },
      { $project: { _id: 0, name: { $ifNull: [{ $arrayElemAt: ['$d.name', 0] }, 'Unassigned'] }, net: 1 } },
    ]) : [],
    Attendance.aggregate([{ $match: { date: { $gte: `${months[0].key}-01` } } }, { $group: { _id: { $substr: ['$date', 0, 7] }, onTime: { $sum: { $cond: ['$isLate', 0, 1] } }, late: { $sum: { $cond: ['$isLate', 1, 0] } } } }]),
    Payroll.aggregate([{ $group: { _id: { y: '$year', m: '$month' }, net: { $sum: '$net' }, gross: { $sum: '$gross' } } }]),
  ]);
  const hMap = new Map(hires.map((h) => [h._id, h.count]));
  const aMap = new Map(attAgg.map((a) => [a._id, a]));
  const pMap = new Map(payTrend.map((p) => [`${p._id.y}-${String(p._id.m).padStart(2, '0')}`, p]));
  res.json({
    success: true,
    data: {
      hiresByMonth: months.map((m) => ({ month: m.label, hires: hMap.get(m.key) || 0 })),
      attendanceTrend: months.map((m) => ({ month: m.label, onTime: aMap.get(m.key)?.onTime || 0, late: aMap.get(m.key)?.late || 0 })),
      payrollTrend: months.map((m) => ({ month: m.label, net: round2(pMap.get(m.key)?.net || 0), gross: round2(pMap.get(m.key)?.gross || 0) })),
      leaveByType: leaveByType.map((l) => ({ name: l._id, value: l.days })),
      payrollByDepartment: payrollByDept.map((p) => ({ name: p.name, net: round2(p.net) })),
      payrollPeriod: lastPay ? `${MONTHS[lastPay.month - 1]} ${lastPay.year}` : null,
    },
  });
});

// ---------- MANAGER ----------
exports.manager = asyncHandler(async (req, res) => {
  if (!req.employee) throw new ApiError(400, 'No employee profile is linked to this account');
  const today = todayStr();
  const team = await Employee.find({ manager: req.employee._id, status: { $in: ACTIVE_STATUSES } }).select('_id').lean();
  const ids = team.map((t) => t._id);
  const days = eachWeekday(addDays(today, -10), today).slice(-7);
  const [records, leaves, pendingCount, pendingList, recentLeaves, recentCheckIns] = await Promise.all([
    Attendance.find({ employee: { $in: ids }, date: { $in: days } }).lean(),
    Leave.find({ employee: { $in: ids }, status: 'Approved', startDate: { $lte: today }, endDate: { $gte: days[0] || today } }).lean(),
    Leave.countDocuments({ employee: { $in: ids }, status: 'Pending' }),
    leavePop(Leave.find({ employee: { $in: ids }, status: 'Pending' }).sort({ createdAt: -1 }).limit(5)).lean(),
    leavePop(Leave.find({ employee: { $in: ids } }).sort({ createdAt: -1 }).limit(5)).lean(),
    Attendance.find({ employee: { $in: ids } }).populate({ path: 'employee', select: 'user', populate: { path: 'user', select: 'name' } }).sort({ checkIn: -1 }).limit(5).lean(),
  ]);
  const chart = days.map((d) => {
    const recs = records.filter((r) => r.date === d);
    const onLeave = new Set(leaves.filter((l) => l.startDate <= d && l.endDate >= d).map((l) => String(l.employee)));
    const present = recs.filter((r) => !r.isLate).length; const late = recs.filter((r) => r.isLate).length;
    return { day: dayLabel(d), date: d, present, late, leave: onLeave.size, absent: Math.max(ids.length - recs.length - onLeave.size, 0) };
  });
  const todayRow = chart.find((c) => c.date === today);
  const activity = [
    ...recentLeaves.map((l) => ({ type: 'leave', title: `${l.employee?.user?.name} requested ${l.days} day(s) ${l.leaveType} leave`, detail: l.status, time: l.createdAt })),
    ...recentCheckIns.map((a) => ({ type: 'attendance', title: `${a.employee?.user?.name} checked in${a.isLate ? ' (late)' : ''}`, detail: a.date, time: a.checkIn })),
  ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);
  res.json({
    success: true,
    data: {
      stats: { teamSize: ids.length, presentToday: todayRow ? todayRow.present + todayRow.late : 0, absentToday: todayRow ? todayRow.absent : 0, onLeaveToday: todayRow ? todayRow.leave : 0, pendingLeaves: pendingCount },
      teamAttendance: chart, pendingLeaves: pendingList, recentActivity: activity,
    },
  });
});

// ---------- EMPLOYEE ----------
exports.employee = asyncHandler(async (req, res) => {
  const emp = req.employee;
  if (!emp) throw new ApiError(400, 'No employee profile is linked to this account');
  const today = todayStr();
  const { year, month } = currentYM();
  const { start, end } = monthRange(year, month);
  const [full, todayRec, recentLeaves, latestPayroll, monthRecs, monthLeaves, last] = await Promise.all([
    Employee.findById(emp._id).populate('department', 'name').populate({ path: 'manager', select: 'user', populate: { path: 'user', select: 'name' } }).lean(),
    Attendance.findOne({ employee: emp._id, $or: [{ date: today }, { checkOut: null }] }).sort('-checkIn').lean(),
    Leave.find({ employee: emp._id }).sort({ createdAt: -1 }).limit(5).lean(),
    Payroll.findOne({ employee: emp._id }).sort({ year: -1, month: -1 }).lean(),
    Attendance.find({ employee: emp._id, date: { $gte: start, $lte: end } }).lean(),
    Leave.find({ employee: emp._id, status: 'Approved', startDate: { $lte: end }, endDate: { $gte: start } }).lean(),
    Attendance.find({ employee: emp._id }).sort({ date: -1 }).limit(7).lean(),
  ]);
  const open = todayRec && (todayRec.date === today || (!todayRec.checkOut && Date.now() - new Date(todayRec.checkIn) < 20 * 3600e3)) ? todayRec : null;
  res.json({
    success: true,
    data: {
      profile: { name: req.user.name, email: req.user.email, role: req.user.role, employeeId: full.employeeId, designation: full.designation, department: full.department?.name, manager: full.manager?.user?.name, joiningDate: full.joiningDate, avatar: full.avatar, status: full.status },
      today: open, leaveBalance: full.leaveBalance, recentLeaves, latestPayroll: latestPayroll || null,
      monthSummary: summarize(monthRecs, monthLeaves, start, end),
      lastDays: last.reverse().map((r) => ({ day: dayLabel(r.date), hours: r.workingHours || 0 })),
    },
  });
});
