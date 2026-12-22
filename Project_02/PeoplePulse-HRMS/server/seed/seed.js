/* Demo data seeder. Safe to run repeatedly (everything is upserted / only created when missing).
 *   npm run seed          -> add demo data that is missing
 *   npm run seed:reset    -> WIPE all collections, then seed (refused in production)
 */
const mongoose = require('mongoose');
const config = require('../config');
const connectDB = require('../config/db');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Notification = require('../models/Notification');
const nextEmployeeId = require('../utils/employeeId');
const { round2 } = require('../utils/money');
const { compute } = require('../services/payrollService');
const { LEAVE_KEY } = require('../utils/constants');
const { todayStr, addDays, isWeekend, eachWeekday, weekdaysBetween, zonedToUtc, lastMonths, monthRange } = require('../utils/time');

const PASSWORDS = { ADMIN: 'Admin@123', MANAGER: 'Manager@123', EMPLOYEE: 'Employee@123' };
const DEPARTMENTS = [
  { name: 'Engineering', description: 'Product engineering, QA and DevOps', head: 'rahul' },
  { name: 'Sales & Marketing', description: 'Sales, marketing and content', head: 'priya' },
  { name: 'Human Resources', description: 'Hiring, people operations and payroll', head: 'ananya' },
  { name: 'Finance & Operations', description: 'Accounts, payroll processing and operations', head: 'priya' },
];
// key, name, email, role, department, designation, manager key, basic salary, gender, phone
const PEOPLE = [
  ['ananya', 'Ananya Sharma', 'hr.admin@peoplepulse.com', 'ADMIN', 'Human Resources', 'HR Director', null, 95000, 'Female', '9810000001'],
  ['rahul', 'Rahul Verma', 'rahul.verma@peoplepulse.com', 'MANAGER', 'Engineering', 'Engineering Manager', 'ananya', 110000, 'Male', '9810000002'],
  ['priya', 'Priya Nair', 'priya.nair@peoplepulse.com', 'MANAGER', 'Sales & Marketing', 'Business Operations Manager', 'ananya', 98000, 'Female', '9810000003'],
  ['arjun', 'Arjun Mehta', 'arjun.mehta@peoplepulse.com', 'EMPLOYEE', 'Engineering', 'Senior Software Engineer', 'rahul', 85000, 'Male', '9810000011'],
  ['neha', 'Neha Kapoor', 'neha.kapoor@peoplepulse.com', 'EMPLOYEE', 'Engineering', 'Frontend Developer', 'rahul', 62000, 'Female', '9810000012'],
  ['karan', 'Karan Singh', 'karan.singh@peoplepulse.com', 'EMPLOYEE', 'Engineering', 'Backend Developer', 'rahul', 68000, 'Male', '9810000013'],
  ['sneha', 'Sneha Iyer', 'sneha.iyer@peoplepulse.com', 'EMPLOYEE', 'Engineering', 'QA Engineer', 'rahul', 52000, 'Female', '9810000014'],
  ['vikram', 'Vikram Joshi', 'vikram.joshi@peoplepulse.com', 'EMPLOYEE', 'Engineering', 'DevOps Engineer', 'rahul', 72000, 'Male', '9810000015'],
  ['isha', 'Isha Gupta', 'isha.gupta@peoplepulse.com', 'EMPLOYEE', 'Sales & Marketing', 'Marketing Executive', 'priya', 48000, 'Female', '9810000016'],
  ['rohan', 'Rohan Desai', 'rohan.desai@peoplepulse.com', 'EMPLOYEE', 'Sales & Marketing', 'Sales Executive', 'priya', 46000, 'Male', '9810000017'],
  ['meera', 'Meera Pillai', 'meera.pillai@peoplepulse.com', 'EMPLOYEE', 'Sales & Marketing', 'Content Strategist', 'priya', 50000, 'Female', '9810000018'],
  ['aditya', 'Aditya Rao', 'aditya.rao@peoplepulse.com', 'EMPLOYEE', 'Finance & Operations', 'Accountant', 'priya', 54000, 'Male', '9810000019'],
  ['divya', 'Divya Menon', 'divya.menon@peoplepulse.com', 'EMPLOYEE', 'Finance & Operations', 'Payroll Analyst', 'priya', 51000, 'Female', '9810000020'],
  ['sanjay', 'Sanjay Patel', 'sanjay.patel@peoplepulse.com', 'EMPLOYEE', 'Finance & Operations', 'Finance Associate', 'priya', 44000, 'Male', '9810000021'],
  ['pooja', 'Pooja Reddy', 'pooja.reddy@peoplepulse.com', 'EMPLOYEE', 'Human Resources', 'HR Executive', 'ananya', 47000, 'Female', '9810000022'],
];

// Deterministic pseudo-random number in [0,1) so seeded data looks the same on every run.
function rnd(a, b) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const nextWeekday = (d) => { let x = d; while (isWeekend(x)) x = addDays(x, 1); return x; };
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

async function reset() {
  if (config.env === 'production') throw new Error('Refusing to reset data when NODE_ENV=production');
  await Promise.all([User, Employee, Department, Attendance, Leave, Payroll, Notification].map((m) => m.deleteMany({})));
  console.log('All collections cleared.');
}

async function seedPeople() {
  const deptDocs = {};
  for (const d of DEPARTMENTS) {
    deptDocs[d.name] = await Department.findOneAndUpdate({ name: d.name }, { $setOnInsert: { name: d.name, description: d.description, status: 'Active' } }, { upsert: true, new: true });
  }
  const emps = {};
  let created = 0;
  for (const [key, name, email, role, dept, designation, , basic, gender, phone] of PEOPLE) {
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name, email, password: PASSWORDS[role], role });
    let emp = await Employee.findOne({ user: user._id });
    if (!emp) {
      const idx = PEOPLE.findIndex((p) => p[0] === key);
      emp = await Employee.create({
        user: user._id, employeeId: await nextEmployeeId(), phone, gender, designation, department: deptDocs[dept]._id, status: 'Active',
        address: `${12 + idx}, Sector ${10 + idx}, Ghaziabad, Uttar Pradesh`,
        joiningDate: new Date(Date.UTC(2022 + (idx % 4), (idx * 2) % 12, 3 + idx)),
        salary: { basic, hra: round2(basic * 0.4), allowances: round2(basic * 0.15), bonus: 0, deductions: round2(basic * 0.12) },
      });
      created += 1;
    }
    emps[key] = emp;
  }
  // relationships (idempotent)
  for (const p of PEOPLE) if (p[6]) await Employee.updateOne({ _id: emps[p[0]]._id }, { manager: emps[p[6]]._id });
  for (const d of DEPARTMENTS) await Department.updateOne({ _id: deptDocs[d.name]._id }, { manager: emps[d.head]._id });
  console.log(`People: ${PEOPLE.length} (${created} newly created), departments: ${DEPARTMENTS.length}`);
  return emps;
}

// Leave sets are created only for employees who have no leave records yet (keeps the seed repeatable).
async function seedLeaves(emps) {
  const today = todayStr();
  let count = 0;
  const plan = {
    arjun: [['Approved', 'Casual', -21, 2, 'Family function'], ['Approved', 'Sick', -9, 1, 'Seasonal fever']],
    neha: [['Pending', 'Casual', 6, 2, 'Visiting relatives out of town']],
    karan: [['Approved', 'Earned', -30, 3, 'Short vacation'], ['Pending', 'Sick', 3, 1, 'Dental appointment']],
    sneha: [['Rejected', 'Casual', -14, 1, 'Personal errand', 'Release testing in progress, please reschedule']],
    vikram: [['Approved', 'Casual', 10, 2, 'Sister\'s wedding']],
    isha: [['Pending', 'Earned', 8, 4, 'Planned trip to Goa']],
    rohan: [['Approved', 'Sick', -5, 2, 'Viral infection'], ['Cancelled', 'Casual', -12, 1, 'Plans changed']],
    meera: [['Approved', 'Earned', -18, 2, 'Home renovation work']],
    aditya: [['Pending', 'Casual', 4, 1, 'Bank work']],
    divya: [['Rejected', 'Earned', -7, 2, 'Extended weekend', 'Month-end payroll processing']],
    pooja: [['Approved', 'Casual', -3, 1, 'Personal work']],
    rahul: [['Pending', 'Earned', 12, 3, 'Family trip']],
  };
  for (const [key, items] of Object.entries(plan)) {
    const emp = emps[key];
    if (await Leave.exists({ employee: emp._id })) continue;
    for (const [status, type, offset, span, reason, remarks = ''] of items) {
      const start = nextWeekday(addDays(today, offset));
      let end = start; let n = 1;
      while (n < span) { end = nextWeekday(addDays(end, 1)); n += 1; }
      const days = weekdaysBetween(start, end);
      const reviewer = PEOPLE.find((p) => p[0] === key)[6];
      const reviewerUser = reviewer ? emps[reviewer].user : null;
      const history = [{ action: 'Applied', by: emp.user, remarks: reason, at: new Date(Date.now() - 864e5 * 25) }];
      if (['Approved', 'Rejected'].includes(status)) history.push({ action: status, by: reviewerUser, remarks, at: new Date(Date.now() - 864e5 * 20) });
      if (status === 'Cancelled') history.push({ action: 'Cancelled', by: emp.user, remarks: 'Cancelled by employee', at: new Date() });
      await Leave.create({
        employee: emp._id, leaveType: type, startDate: start, endDate: end, days, reason, status, remarks,
        reviewedBy: ['Approved', 'Rejected'].includes(status) ? reviewerUser : undefined, reviewedAt: ['Approved', 'Rejected'].includes(status) ? new Date() : undefined,
        balanceDeducted: status === 'Approved', history,
      });
      if (status === 'Approved') await Employee.updateOne({ _id: emp._id }, { $inc: { [`leaveBalance.${LEAVE_KEY[type]}`]: -days } });
      count += 1;
    }
  }
  console.log(`Leaves: ${count} created`);
}

async function seedAttendance(emps) {
  const today = todayStr();
  const days = eachWeekday(addDays(today, -60), today);
  const now = new Date();
  const tracked = PEOPLE.filter((p) => p[3] !== 'ADMIN');
  const approved = await Leave.find({ status: 'Approved' }).lean();
  const ops = [];
  tracked.forEach(([key], ei) => {
    const emp = emps[key];
    const myLeaves = approved.filter((l) => String(l.employee) === String(emp._id));
    days.forEach((date, di) => {
      if (myLeaves.some((l) => l.startDate <= date && l.endDate >= date)) return;
      const r = rnd(ei, di);
      if (date === today && key === 'arjun') return; // demo employee can check in live
      if (r < 0.05 && date !== today) return; // absent
      const inMin = r < 0.22 ? 9 * 60 + 50 + Math.floor(rnd(ei, di + 99) * 50) : 9 * 60 + 5 + Math.floor(rnd(ei, di + 77) * 25);
      const checkIn = zonedToUtc(date, hhmm(inMin));
      if (checkIn > now) return;
      let checkOut = null; let hours = 0; let status = 'Present';
      const outMin = 17 * 60 + 30 + Math.floor(rnd(ei, di + 55) * 100);
      const out = zonedToUtc(date, hhmm(outMin));
      if (date !== today || out < now) {
        checkOut = r > 0.95 ? zonedToUtc(date, hhmm(inMin + 210)) : out; // a few half days
        hours = round2((checkOut - checkIn) / 3600e3);
        if (hours < config.halfDayHours) status = 'Half Day';
      }
      ops.push({ updateOne: { filter: { employee: emp._id, date }, update: { $setOnInsert: { employee: emp._id, date, checkIn, checkOut, workingHours: hours, status, isLate: inMin > 9 * 60 + 30 + config.lateGraceMinutes } }, upsert: true } });
    });
  });
  const r = await Attendance.bulkWrite(ops);
  console.log(`Attendance: ${r.upsertedCount} records inserted`);
}

async function seedPayroll(emps) {
  const months = lastMonths(4).slice(0, 3); // 3 completed months; current month is left for the demo "Generate payroll"
  let n = 0;
  for (const m of months) {
    const { end } = monthRange(m.year, m.month);
    for (const p of PEOPLE) {
      const emp = emps[p[0]];
      const calc = compute({ ...emp.salary.toObject(), bonus: m.month % 3 === 0 ? round2(p[7] * 0.05) : 0 });
      const res = await Payroll.updateOne({ employee: emp._id, month: m.month, year: m.year }, { $setOnInsert: { employee: emp._id, month: m.month, year: m.year, ...calc, status: 'Paid', paidOn: new Date(`${end}T10:00:00Z`), generatedBy: emps.ananya.user } }, { upsert: true });
      if (res.upsertedCount) n += 1;
    }
  }
  console.log(`Payroll: ${n} records inserted`);
}

async function seedNotifications(emps) {
  let n = 0;
  const pending = await Leave.find({ status: 'Pending' }).populate({ path: 'employee', populate: { path: 'user', select: 'name' } }).lean();
  for (const p of PEOPLE) {
    const user = emps[p[0]].user;
    if (await Notification.exists({ user })) continue;
    const items = [{ title: 'Welcome to PeoplePulse', message: 'Your account is ready. Explore your dashboard to get started.', type: 'ANNOUNCEMENT', link: '/dashboard' }];
    if (p[3] !== 'ADMIN') items.push({ title: 'Payroll generated', message: 'Your latest salary slip is available in My Payroll.', type: 'PAYROLL', link: '/my-payroll' });
    if (p[3] === 'ADMIN') pending.forEach((l) => items.push({ title: 'New leave request', message: `${l.employee.user.name} applied for ${l.days} day(s) of ${l.leaveType} leave.`, type: 'LEAVE', link: '/leaves' }));
    if (p[3] === 'MANAGER') pending.filter((l) => String(l.employee.manager) === String(emps[p[0]]._id)).forEach((l) => items.push({ title: 'New leave request', message: `${l.employee.user.name} applied for ${l.days} day(s) of ${l.leaveType} leave.`, type: 'LEAVE', link: '/leave-approvals' }));
    await Notification.insertMany(items.map((i) => ({ ...i, user })));
    n += items.length;
  }
  console.log(`Notifications: ${n} created`);
}

(async () => {
  try {
    config.validate();
    await connectDB(config.mongoUri);
    if (process.argv.includes('--reset')) await reset();
    const emps = await seedPeople();
    await seedLeaves(emps);
    await seedAttendance(emps);
    await seedPayroll(emps);
    await seedNotifications(emps);
    console.log('\nSeed complete. Demo logins:');
    console.log('  ADMIN    hr.admin@peoplepulse.com     /', PASSWORDS.ADMIN);
    console.log('  MANAGER  rahul.verma@peoplepulse.com  /', PASSWORDS.MANAGER, '(Engineering)');
    console.log('  MANAGER  priya.nair@peoplepulse.com   /', PASSWORDS.MANAGER, '(Sales & Finance)');
    console.log('  EMPLOYEE arjun.mehta@peoplepulse.com  /', PASSWORDS.EMPLOYEE, '(+ 11 more, same password)');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
