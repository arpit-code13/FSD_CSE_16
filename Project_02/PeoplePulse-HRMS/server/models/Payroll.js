const mongoose = require('mongoose');

const money = { type: Number, min: 0, default: 0 };

const payrollSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    basic: money, hra: money, allowances: money, bonus: money, deductions: money,
    gross: money, // basic + hra + allowances + bonus
    net: money, // gross - deductions
    status: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
    paidOn: Date,
    remarks: { type: String, trim: true, maxlength: 200, default: '' },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// No duplicate payroll for the same employee and pay period.
payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Payroll', payrollSchema);
