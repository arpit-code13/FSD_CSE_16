const Department = require('../models/Department');
const Employee = require('../models/Employee');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const populateDept = (q) => q.populate({ path: 'manager', select: 'employeeId user', populate: { path: 'user', select: 'name' } });

async function assertManager(id) {
  if (!id) return;
  const emp = await Employee.findById(id);
  if (!emp) throw new ApiError(400, 'Selected manager does not exist');
  const user = await User.findById(emp.user);
  if (!user || !['MANAGER', 'ADMIN'].includes(user.role)) throw new ApiError(400, 'Department head must have the Manager or Admin role');
}

exports.list = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const [depts, counts] = await Promise.all([
    populateDept(Department.find(filter)).sort('name').lean(),
    Employee.aggregate([{ $match: { status: { $ne: 'Terminated' } } }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, data: depts.map((d) => ({ ...d, employeeCount: map.get(String(d._id)) || 0 })) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const dept = await populateDept(Department.findById(req.params.id)).lean();
  if (!dept) throw new ApiError(404, 'Department not found');
  const employees = await Employee.find({ department: dept._id }).populate('user', 'name email').sort('employeeId').select('employeeId designation status user').lean();
  res.json({ success: true, data: { ...dept, employees } });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, description, manager, status } = req.body;
  await assertManager(manager);
  const dept = await Department.create({ name, description, manager: manager || undefined, status });
  if (manager) await Employee.updateMany({ department: dept._id, manager: null, _id: { $ne: manager } }, { manager });
  res.status(201).json({ success: true, message: 'Department created', data: await populateDept(Department.findById(dept._id)).lean() });
});

exports.update = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  const { name, description, manager, status } = req.body;
  if (manager !== undefined) await assertManager(manager);
  if (name !== undefined) dept.name = name;
  if (description !== undefined) dept.description = description;
  if (status) dept.status = status;
  if (manager !== undefined) dept.manager = manager || undefined;
  await dept.save();
  // Employees in this department without a manager now report to the new department head.
  if (manager) await Employee.updateMany({ department: dept._id, manager: null, _id: { $ne: manager } }, { manager });
  res.json({ success: true, message: 'Department updated', data: await populateDept(Department.findById(dept._id)).lean() });
});

// Safe delete: blocked while employees belong to it, unless ?reassignTo=<otherDepartmentId> moves them first.
exports.remove = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  const count = await Employee.countDocuments({ department: dept._id });
  if (count > 0) {
    const target = req.query.reassignTo;
    if (!target) throw new ApiError(409, `${count} employee(s) belong to this department. Reassign them to another department before deleting.`);
    if (String(target) === String(dept._id) || !(await Department.exists({ _id: target }))) throw new ApiError(400, 'Invalid department selected for reassignment');
    await Employee.updateMany({ department: dept._id }, { department: target });
  }
  await dept.deleteOne();
  res.json({ success: true, message: count ? `Department deleted and ${count} employee(s) reassigned` : 'Department deleted' });
});
