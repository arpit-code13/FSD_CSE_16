const PDFDocument = require('pdfkit');
const { MONTHS } = require('../utils/time');

const inr = (n) => `INR ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Streams a salary slip PDF. `p` is a payroll document with employee (user, department) populated.
exports.streamSlip = (res, p) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const period = `${MONTHS[p.month - 1]} ${p.year}`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Salary-Slip-${p.employee.employeeId}-${p.year}-${String(p.month).padStart(2, '0')}.pdf"`);
  doc.pipe(res);

  doc.rect(0, 0, 595, 110).fill('#0B1230');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('PeoplePulse HRMS', 50, 38);
  doc.font('Helvetica').fontSize(11).fillColor('#C7D2FE').text(`Salary Slip - ${period}`, 50, 66);

  doc.fillColor('#0F172A').fontSize(10);
  const info = [
    ['Employee', p.employee.user?.name], ['Employee ID', p.employee.employeeId],
    ['Department', p.employee.department?.name || '-'], ['Designation', p.employee.designation || '-'],
    ['Pay period', period], ['Payment status', p.status + (p.paidOn ? ` (${p.paidOn.toISOString().slice(0, 10)})` : '')],
  ];
  info.forEach(([k, v], i) => {
    const x = i % 2 === 0 ? 50 : 320; const y = 135 + Math.floor(i / 2) * 24;
    doc.font('Helvetica').fillColor('#64748B').text(k, x, y).font('Helvetica-Bold').fillColor('#0F172A').text(String(v || '-'), x + 90, y);
  });

  const row = (label, amount, y, bold, fill) => {
    if (fill) doc.rect(50, y - 6, 495, 24).fill(fill);
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fillColor('#0F172A').fontSize(10).text(label, 62, y).text(inr(amount), 350, y, { width: 180, align: 'right' });
  };
  let y = 235;
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#4F46E5').text('Earnings', 50, y); y += 24;
  [['Basic salary', p.basic], ['House rent allowance (HRA)', p.hra], ['Other allowances', p.allowances], ['Bonus', p.bonus]].forEach(([l, a], i) => { row(l, a, y, false, i % 2 ? '#F8FAFC' : null); y += 26; });
  row('Gross salary', p.gross, y, true, '#EEF2FF'); y += 40;
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#4F46E5').text('Deductions', 50, y); y += 24;
  row('Total deductions', p.deductions, y, false, '#F8FAFC'); y += 44;
  doc.rect(50, y, 495, 44).fill('#0B1230');
  doc.fillColor('#C7D2FE').font('Helvetica').fontSize(10).text('NET SALARY', 62, y + 8).fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(16).text(inr(p.net), 300, y + 14, { width: 230, align: 'right' });
  doc.fillColor('#94A3B8').font('Helvetica').fontSize(8).text('This is a system-generated salary slip and does not require a signature.', 50, 760, { align: 'center', width: 495 });
  doc.end();
};
