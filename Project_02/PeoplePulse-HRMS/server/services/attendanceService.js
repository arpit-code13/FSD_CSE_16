const { eachWeekday, todayStr } = require('../utils/time');
const { round2 } = require('../utils/money');

// Set of weekday dates (inside [start,end]) covered by approved leaves.
const leaveDateSet = (leaves, start, end) => {
  const set = new Set();
  leaves.forEach((l) => eachWeekday(l.startDate > start ? l.startDate : start, l.endDate < end ? l.endDate : end).forEach((d) => set.add(d)));
  return set;
};

// Attendance summary for one employee over [start,end].
// Absent = a past weekday with no attendance record and no approved leave.
const summarize = (records, leaves, start, end) => {
  const today = todayStr();
  const cap = end > today ? today : end;
  const attended = new Set(records.map((r) => r.date));
  const leaveSet = leaveDateSet(leaves, start, end);
  let absent = 0;
  for (const d of eachWeekday(start, cap)) if (d < today && !attended.has(d) && !leaveSet.has(d)) absent += 1;
  const half = records.filter((r) => r.status === 'Half Day').length;
  const late = records.filter((r) => r.isLate && r.status !== 'Half Day').length;
  return {
    present: records.length - half - late,
    late,
    halfDay: half,
    leave: [...leaveSet].filter((d) => d <= cap).length,
    absent,
    attendedDays: records.length,
    workingDays: eachWeekday(start, end).length,
    totalHours: round2(records.reduce((s, r) => s + (r.workingHours || 0), 0)),
  };
};

// Display status of a record: Present | Late | Half Day
const displayStatus = (r) => (r.status === 'Half Day' ? 'Half Day' : r.isLate ? 'Late' : 'Present');

module.exports = { leaveDateSet, summarize, displayStatus };
