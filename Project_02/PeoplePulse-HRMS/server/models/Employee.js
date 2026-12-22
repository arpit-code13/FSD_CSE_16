const mongoose = require('mongoose');
const config = require('../config');
const { EMPLOYEE_STATUSES } = require('../utils/constants');

const money = { type: Number, min: [0, 'Amount cannot be negative'], default: 0 };
const salarySchema = new mongoose.Schema({ basic: money, hra: money, allowances: money, bonus: money, deductions: money }, { _id: false });
const balance = (key) => ({ type: Number, min: 0, default: config.defaultLeaveBalance[key] });

// name + email live on the User document (no duplication); everything HR-related lives here.
const employeeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true },
    phone: { type: String, trim: true, match: [/^[0-9+\-\s()]{7,15}$/, 'Invalid phone number'] },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    address: { type: String, trim: true, maxlength: 300 },
    avatar: { type: String, trim: true, maxlength: 500 },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', index: true },
    designation: { type: String, trim: true, default: 'Employee', maxlength: 80 },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', index: true },
    joiningDate: { type: Date, default: Date.now },
    status: { type: String, enum: EMPLOYEE_STATUSES, default: 'Active', index: true },
    salary: { type: salarySchema, default: () => ({}) },
    leaveBalance: { casual: balance('casual'), sick: balance('sick'), earned: balance('earned') },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);
