const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const nextEmployeeId = require('../utils/employeeId');
const escapeRegex = require('../utils/escapeRegex');
const { getPage, meta } = require('../utils/pagination');
const { ACTIVE_STATUSES } = require('../utils/constants');

const populateEmp = (q) =>
  q.populate('user', 'name email role isActive lastLogin')
    .populate('department', 'name')
    .populate({ path: 'manager', select: 'employeeId user', populate: { path: 'user', select: 'name' } });

const isSelf = (req, emp) => req.employee && String(emp._id) === String(req.employee._id);
// Salary is visible to ADMIN and to the employee themself only.
const shape = (req, emp) => { if (req.user.role !== 'ADMIN' && !isSelf(req, emp)) delete emp.salary; return emp; };
const pickSalary = (s = {}) => Object.fromEntries(['basic', 'hra', 'allowances', 'bonus', 'deductions'].filter((k) => s[k] !== undefined && s[k] !== '').map((k) => [k, Number(s[k])]));

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const { search, department, status } = req.query;
  const filter = {};
  if (req.user.role === 'MANAGER') { if (req.employee) filter.manager = req.employee._id; else filter._id = { $in: [] }; }
  if (department) filter.department = department;
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const uids = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$or = [{ user: { $in: uids } }, { employeeId: rx }, { designation: rx }];
  }
  const [rows, total] = await Promise.all([
    populateEmp(Employee.find(filter)).sort({ employeeId: 1 }).skip(skip).limit(limit).lean(),
    Employee.countDocuments(filter),
  ]);
  res.json({ success: true, data: rows.map((r) => shape(req, r)), pagination: meta(page, limit, total) });
});

// People who can be a manager / department head (role MANAGER or ADMIN), for dropdowns.
exports.managers = asyncHandler(async (req, res) => {
  const uids = await User.find({ role: { $in: ['MANAGER', 'ADMIN'] }, isActive: true }).distinct('_id');
  const rows = await Employee.find({ user: { $in: uids } }).populate('user', 'name role').sort('employeeId').lean();
  res.json({ success: true, data: rows.map((r) => ({ _id: r._id, employeeId: r.employeeId, name: r.user?.name, role: r.user?.role })) });
});

exports.me = asyncHandler(async (req, res) => {
  if (!req.employee) throw new ApiError(404, 'No employee profile is linked to this account');
  const emp = await populateEmp(Employee.findById(req.employee._id)).lean();
  res.json({ success: true, data: emp });
});

exports.updateMe = asyncHandler(async (req, res) => {
  if (!req.employee) throw new ApiError(404, 'No employee profile is linked to this account');
  const { name } = req.body;
  if (name) { req.user.name = name; await req.user.save(); }
  ['phone', 'gender', 'address', 'avatar'].forEach((k) => { if (req.body[k] !== undefined) req.employee[k] = req.body[k]; });
  await req.employee.save();
  const emp = await populateEmp(Employee.findById(req.employee._id)).lean();
  res.json({ success: true, message: 'Profile updated', data: emp });
});

exports.getOne = asyncHandler(async (req, res) => {
  const emp = await populateEmp(Employee.findById(req.params.id)).lean();
  if (!emp) throw new ApiError(404, 'Employee not found');
  const own = isSelf(req, emp);
  if (req.user.role === 'MANAGER' && !own && String(emp.manager?._id) !== String(req.employee?._id)) throw new ApiError(403, 'You can only view your own team members');
  if (req.user.role === 'EMPLOYEE' && !own) throw new ApiError(403, 'You can only view your own profile');
  res.json({ success: true, data: shape(req, emp) });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'EMPLOYEE', phone, gender, address, avatar, department, designation, joiningDate, status = 'Active', salary } = req.body;
  let { manager } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An employee with this email already exists');
  if (department) {
    const d = await Department.findById(department);
    if (!d) throw new ApiError(400, 'Selected department does not exist');
    if (!manager && d.manager) manager = d.manager;
  }
  if (manager && !(await Employee.exists({ _id: manager }))) throw new ApiError(400, 'Selected manager does not exist');
  const user = await User.create({ name, email, password, role, isActive: ACTIVE_STATUSES.includes(status) });
  let emp;
  try {
    emp = await Employee.create({
      user: user._id, employeeId: await nextEmployeeId(), phone, gender, address, avatar, designation, joiningDate, status,
      department: department || undefined, manager: manager || undefined, salary: pickSalary(salary),
    });
  } catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
  res.status(201).json({ success: true, message: 'Employee created', data: await populateEmp(Employee.findById(emp._id)).lean() });
});

exports.update = asyncHandler(async (req, res) => {
  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');
  const user = await User.findById(emp.user);
  const self = String(user._id) === String(req.user._id);
  const b = req.body;

  if (b.email && b.email !== user.email) {
    if (await User.findOne({ email: b.email, _id: { $ne: user._id } })) throw new ApiError(409, 'Another account already uses this email');
    user.email = b.email;
  }
  if (b.name) user.name = b.name;
  if (b.password) user.password = b.password;
  if (b.role && b.role !== user.role) {
    if (self) throw new ApiError(400, 'You cannot change your own role');
    if (user.role === 'MANAGER') {
      await Employee.updateMany({ manager: emp._id }, { $unset: { manager: 1 } });
      await Department.updateMany({ manager: emp._id }, { $unset: { manager: 1 } });
    }
    user.role = b.role;
  }
  if (b.status) {
    if (self && !ACTIVE_STATUSES.includes(b.status)) throw new ApiError(400, 'You cannot deactivate your own account');
    emp.status = b.status;
    user.isActive = ACTIVE_STATUSES.includes(b.status);
  }
  ['phone', 'gender', 'address', 'avatar', 'designation', 'joiningDate'].forEach((k) => { if (b[k] !== undefined) emp[k] = b[k] === '' && k !== 'gender' ? undefined : b[k]; });
  if (b.department !== undefined) {
    if (b.department && !(await Department.exists({ _id: b.department }))) throw new ApiError(400, 'Selected department does not exist');
    emp.department = b.department || undefined;
  }
  if (b.manager !== undefined) {
    if (String(b.manager) === String(emp._id)) throw new ApiError(400, 'An employee cannot be their own manager');
    if (b.manager && !(await Employee.exists({ _id: b.manager }))) throw new ApiError(400, 'Selected manager does not exist');
    emp.manager = b.manager || undefined;
  }
  if (b.salary) Object.entries(pickSalary(b.salary)).forEach(([k, v]) => { emp.salary[k] = v; });
  await user.save();
  await emp.save();
  res.json({ success: true, message: 'Employee updated', data: await populateEmp(Employee.findById(emp._id)).lean() });
});

// DELETE = deactivate (keeps history). DELETE ?permanent=true removes the record only if it has no history.
exports.remove = asyncHandler(async (req, res) => {
  const emp = await Employee.findById(req.params.id);
  if (!emp) throw new ApiError(404, 'Employee not found');
  if (String(emp.user) === String(req.user._id)) throw new ApiError(400, 'You cannot remove your own account');
  if (req.query.permanent === 'true') {
    const [a, l, p] = await Promise.all([Attendance.exists({ employee: emp._id }), Leave.exists({ employee: emp._id }), Payroll.exists({ employee: emp._id })]);
    if (a || l || p) throw new ApiError(409, 'This employee has attendance, leave or payroll history. Deactivate instead of deleting.');
    await Promise.all([
      Notification.deleteMany({ user: emp.user }), User.deleteOne({ _id: emp.user }), Employee.deleteOne({ _id: emp._id }),
      Employee.updateMany({ manager: emp._id }, { $unset: { manager: 1 } }), Department.updateMany({ manager: emp._id }, { $unset: { manager: 1 } }),
    ]);
    return res.json({ success: true, message: 'Employee permanently deleted' });
  }
  emp.status = 'Inactive';
  await emp.save();
  await User.updateOne({ _id: emp.user }, { isActive: false });
  res.json({ success: true, message: 'Employee deactivated' });
});
