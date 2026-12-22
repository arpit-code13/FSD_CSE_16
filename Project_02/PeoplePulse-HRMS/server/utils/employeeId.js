const Employee = require('../models/Employee');

// PP-0001, PP-0002 ... (unique index on employeeId protects against races)
module.exports = async function nextEmployeeId() {
  const last = await Employee.findOne().sort({ employeeId: -1 }).select('employeeId').lean();
  const n = last ? parseInt(last.employeeId.split('-')[1], 10) + 1 : 1;
  return `PP-${String(n).padStart(4, '0')}`;
};
