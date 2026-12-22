const { round2 } = require('../utils/money');

// Gross = basic + HRA + allowances + bonus ; Net = Gross - deductions
exports.compute = (s) => {
  const basic = round2(s.basic); const hra = round2(s.hra); const allowances = round2(s.allowances);
  const bonus = round2(s.bonus); const deductions = round2(s.deductions);
  const gross = round2(basic + hra + allowances + bonus);
  return { basic, hra, allowances, bonus, deductions, gross, net: round2(gross - deductions) };
};
