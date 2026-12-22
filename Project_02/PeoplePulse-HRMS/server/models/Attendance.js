const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // local date of check-in
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, default: null },
    workingHours: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['Present', 'Half Day'], default: 'Present' },
    isLate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One record per employee per day: prevents duplicate check-ins even under race conditions.
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
