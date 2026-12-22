const mongoose = require('mongoose');
const { LEAVE_TYPES } = require('../utils/constants');

const historySchema = new mongoose.Schema(
  {
    action: { type: String, enum: ['Applied', 'Approved', 'Rejected', 'Cancelled'], required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    remarks: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const leaveSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
    leaveType: { type: String, enum: LEAVE_TYPES, required: true },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true },
    days: { type: Number, required: true, min: 1 }, // working days (Mon-Fri)
    reason: { type: String, required: [true, 'Reason is required'], trim: true, maxlength: 500 },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'], default: 'Pending', index: true },
    remarks: { type: String, trim: true, maxlength: 300, default: '' }, // reviewer remarks
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    balanceDeducted: { type: Boolean, default: false }, // guards against double deduction / double refund
    history: [historySchema], // audit trail
  },
  { timestamps: true }
);

leaveSchema.index({ employee: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Leave', leaveSchema);
