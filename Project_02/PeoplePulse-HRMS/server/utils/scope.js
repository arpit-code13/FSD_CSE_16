// Who can see whom: ADMIN -> everyone, MANAGER -> direct team, EMPLOYEE -> self.
const Employee = require('../models/Employee');
const User = require('../models/User');
const escapeRegex = require('./escapeRegex');
const { ACTIVE_STATUSES } = require('./constants');

const teamIds = async (req) => (req.employee ? Employee.find({ manager: req.employee._id }).distinct('_id') : []);

// Employees whose attendance is tracked (active, non-admin), limited to the manager's team for managers.
const trackedFilter = async (req, extra = {}) => {
  const adminIds = await User.find({ role: 'ADMIN' }).distinct('_id');
  const f = { status: { $in: ACTIVE_STATUSES }, user: { $nin: adminIds }, ...extra };
  if (req.user.role === 'MANAGER') {
    if (req.employee) f.manager = req.employee._id; else f._id = { $in: [] };
  }
  return f;
};

// Returns null (no restriction) or an array of employee id strings.
const scopedEmployeeIds = async (req, { department, employee, search } = {}) => {
  let ids = null;
  const restrict = (arr) => {
    const set = new Set(arr.map(String));
    ids = ids === null ? [...set] : ids.filter((i) => set.has(i));
  };
  if (req.user.role === 'MANAGER') restrict(await teamIds(req));
  if (department) restrict(await Employee.find({ department }).distinct('_id'));
  if (employee) restrict([employee]);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const uids = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    restrict(await Employee.find({ $or: [{ user: { $in: uids } }, { employeeId: rx }] }).distinct('_id'));
  }
  return ids;
};

module.exports = { teamIds, trackedFilter, scopedEmployeeIds };
