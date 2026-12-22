/* End-to-end API test. REQUIRES a running API + seeded database:
 *   npm run seed:reset && npm start      (in another terminal)
 *   API_URL=http://localhost:5000 node tests/e2e.js
 * It creates a few temporary records (prefixed "E2E") and cleans up what it can. */
const base = (process.env.API_URL || 'http://localhost:5000') + '/api';
let pass = 0; let fail = 0;
const api = async (method, path, { token, body } = {}) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, json: ct.includes('json') ? await r.json() : null, type: ct };
};
const t = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + extra}`); };
const login = async (email, password) => (await api('POST', '/auth/login', { body: { email, password } })).json?.data?.token;
const ymd = (d) => d.toISOString().slice(0, 10);
const futureWeekday = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1); return ymd(d); };

(async () => {
  const admin = await login('hr.admin@peoplepulse.com', 'Admin@123');
  const mgr = await login('rahul.verma@peoplepulse.com', 'Manager@123');
  const mgr2 = await login('priya.nair@peoplepulse.com', 'Manager@123');
  const emp = await login('arjun.mehta@peoplepulse.com', 'Employee@123');
  const emp2 = await login('isha.gupta@peoplepulse.com', 'Employee@123');
  t('login works for all roles', admin && mgr && mgr2 && emp && emp2);
  let r = await api('POST', '/auth/login', { body: { email: 'arjun.mehta@peoplepulse.com', password: 'Wrong@123' } });
  t('wrong password rejected (401)', r.status === 401);
  r = await api('GET', '/auth/me', { token: emp }); t('/auth/me never exposes password', r.status === 200 && !JSON.stringify(r.json).includes('password'));

  // registration cannot create admins
  const email = `e2e.${Date.now()}@test.com`;
  r = await api('POST', '/auth/register', { body: { name: 'E2E Hacker', email, password: 'Passw0rd1', role: 'ADMIN' } });
  t('public registration creates EMPLOYEE even if role=ADMIN is sent', r.status === 201 && r.json.data.user.role === 'EMPLOYEE', JSON.stringify(r.json));
  r = await api('POST', '/auth/register', { body: { name: 'Dup', email, password: 'Passw0rd1' } }); t('duplicate email rejected (409)', r.status === 409);

  // role permissions
  t('employee blocked from employee list (403)', (await api('GET', '/employees', { token: emp })).status === 403);
  t('employee blocked from admin dashboard (403)', (await api('GET', '/dashboard/admin', { token: emp })).status === 403);
  t('employee blocked from payroll list (403)', (await api('GET', '/payroll', { token: emp })).status === 403);
  t('manager blocked from payroll list (403)', (await api('GET', '/payroll', { token: mgr })).status === 403);
  t('manager blocked from creating employees (403)', (await api('POST', '/employees', { token: mgr, body: {} })).status === 403);
  t('no token -> 401', (await api('GET', '/employees')).status === 401);

  // employees
  r = await api('GET', '/employees?limit=100', { token: admin }); const all = r.json.data;
  t('admin sees all 15 employees (+ any registered)', r.status === 200 && all.length >= 15 && all[0].salary !== undefined);
  r = await api('GET', '/employees?limit=100', { token: mgr });
  t('manager sees only own team (5) without salary', r.json.data.length === 5 && r.json.data.every((e) => e.salary === undefined), JSON.stringify(r.json.pagination));
  const priyaTeamMember = all.find((e) => e.user.email === 'isha.gupta@peoplepulse.com');
  t('manager cannot open another team member (403)', (await api('GET', `/employees/${priyaTeamMember._id}`, { token: mgr })).status === 403);
  const arjun = all.find((e) => e.user.email === 'arjun.mehta@peoplepulse.com');
  t('employee cannot view another profile (403)', (await api('GET', `/employees/${priyaTeamMember._id}`, { token: emp })).status === 403);
  t('employee can view own profile with salary', (await api('GET', `/employees/${arjun._id}`, { token: emp })).json.data.salary.basic > 0);
  r = await api('GET', '/employees?search=arjun', { token: admin }); t('employee search works', r.json.data.length === 1);
  const eng = (await api('GET', '/departments', { token: admin })).json.data.find((d) => d.name === 'Engineering');
  const newEmail = `e2e.emp.${Date.now()}@peoplepulse.com`;
  r = await api('POST', '/employees', { token: admin, body: { name: 'E2E Tester', email: newEmail, password: 'Tester@123', department: eng._id, designation: 'QA Intern', salary: { basic: 30000, hra: 12000, allowances: 3000, deductions: 2000 } } });
  t('admin creates employee with auto ID + default manager', r.status === 201 && /^PP-\d{4}$/.test(r.json.data.employeeId) && r.json.data.manager, JSON.stringify(r.json));
  const newId = r.json.data._id;
  t('duplicate employee email rejected (409)', (await api('POST', '/employees', { token: admin, body: { name: 'E2E Tester', email: newEmail, password: 'Tester@123' } })).status === 409);
  t('invalid salary rejected (422)', (await api('POST', '/employees', { token: admin, body: { name: 'Bad Salary', email: 'bad@x.com', password: 'Tester@123', salary: { basic: -5 } } })).status === 422);
  r = await api('PUT', `/employees/${newId}`, { token: admin, body: { name: 'E2E Tester', email: newEmail, designation: 'QA Engineer' } }); t('admin edits employee', r.status === 200 && r.json.data.designation === 'QA Engineer');
  const newTok = await login(newEmail, 'Tester@123'); t('new employee can log in', !!newTok);
  r = await api('DELETE', `/employees/${newId}`, { token: admin }); t('admin deactivates employee', r.status === 200);
  t('deactivated employee cannot log in (403)', (await api('POST', '/auth/login', { body: { email: newEmail, password: 'Tester@123' } })).status === 403);
  t('deactivated user token is rejected (401)', (await api('GET', '/auth/me', { token: newTok })).status === 401);
  t('permanent delete works for employee without history', (await api('DELETE', `/employees/${newId}?permanent=true`, { token: admin })).status === 200);

  // departments
  const dn = `E2E Dept ${Date.now()}`;
  r = await api('POST', '/departments', { token: admin, body: { name: dn, description: 'temp' } }); t('department created', r.status === 201);
  const dId = r.json.data._id;
  t('duplicate department rejected (409)', (await api('POST', '/departments', { token: admin, body: { name: dn } })).status === 409);
  t('employee cannot create department (403)', (await api('POST', '/departments', { token: emp, body: { name: 'X1' } })).status === 403);
  t('department edit works', (await api('PUT', `/departments/${dId}`, { token: admin, body: { name: dn, description: 'edited' } })).json.data.description === 'edited');
  t('department with employees cannot be deleted (409)', (await api('DELETE', `/departments/${eng._id}`, { token: admin })).status === 409);
  t('empty department deleted', (await api('DELETE', `/departments/${dId}`, { token: admin })).status === 200);

  // attendance
  r = await api('POST', '/attendance/checkout', { token: emp }); t('checkout without check-in rejected (400)', r.status === 400);
  r = await api('POST', '/attendance/checkin', { token: emp }); t('check-in works', r.status === 201, JSON.stringify(r.json));
  t('duplicate check-in rejected (409)', (await api('POST', '/attendance/checkin', { token: emp })).status === 409);
  r = await api('POST', '/attendance/checkout', { token: emp }); t('check-out works + hours calculated', r.status === 200 && r.json.data.workingHours >= 0 && r.json.data.checkOut);
  t('second check-out rejected (400)', (await api('POST', '/attendance/checkout', { token: emp })).status === 400);
  r = await api('GET', '/attendance/my', { token: emp }); t('attendance history + summary', r.status === 200 && r.json.data.length > 5 && r.json.summary.totalHours > 0);
  r = await api('GET', '/attendance/daily', { token: admin }); t('admin daily attendance counts', r.status === 200 && r.json.counts.total >= 14, JSON.stringify(r.json.counts));
  r = await api('GET', '/attendance/daily', { token: mgr }); t('manager daily attendance limited to team', r.json.counts.total === 5, JSON.stringify(r.json.counts));
  r = await api('GET', '/attendance/reports', { token: admin }); t('monthly report', r.status === 200 && r.json.data.length >= 14);
  t('admin cannot check in (not tracked, 403)', (await api('POST', '/attendance/checkin', { token: admin })).status === 403);
  t('employee cannot read attendance reports (403)', (await api('GET', '/attendance/reports', { token: emp })).status === 403);

  // leaves
  const s = futureWeekday(40);
  r = await api('POST', '/leaves', { token: emp, body: { leaveType: 'Casual', startDate: '2020-01-06', endDate: '2020-01-06', reason: 'In the past ok' } }); t('past-date leave rejected', r.status === 400);
  r = await api('POST', '/leaves', { token: emp, body: { leaveType: 'Casual', startDate: s, endDate: '2020-01-01', reason: 'Backwards range' } }); t('end before start rejected', r.status === 400);
  const before = (await api('GET', '/leaves/my', { token: emp })).json.balance.casual;
  r = await api('POST', '/leaves', { token: emp, body: { leaveType: 'Casual', startDate: s, endDate: s, reason: 'E2E leave test' } }); t('leave applied', r.status === 201, JSON.stringify(r.json));
  const lId = r.json.data?._id;
  t('overlapping leave rejected (409)', (await api('POST', '/leaves', { token: emp, body: { leaveType: 'Sick', startDate: s, endDate: s, reason: 'Overlap attempt' } })).status === 409);
  t('balance NOT deducted while pending', (await api('GET', '/leaves/my', { token: emp })).json.balance.casual === before);
  t('other team manager cannot approve (403)', (await api('PUT', `/leaves/${lId}/status`, { token: mgr2, body: { status: 'Approved' } })).status === 403);
  t('employee cannot approve (403)', (await api('PUT', `/leaves/${lId}/status`, { token: emp2, body: { status: 'Approved' } })).status === 403);
  t('reject without remarks rejected (422)', (await api('PUT', `/leaves/${lId}/status`, { token: mgr, body: { status: 'Rejected' } })).status === 422);
  r = await api('PUT', `/leaves/${lId}/status`, { token: mgr, body: { status: 'Approved', remarks: 'ok' } }); t('manager approves team leave', r.status === 200 && r.json.data.status === 'Approved', JSON.stringify(r.json));
  t('balance deducted exactly once', (await api('GET', '/leaves/my', { token: emp })).json.balance.casual === before - 1);
  t('approving twice rejected (409)', (await api('PUT', `/leaves/${lId}/status`, { token: mgr, body: { status: 'Approved' } })).status === 409);
  t('balance still deducted once', (await api('GET', '/leaves/my', { token: emp })).json.balance.casual === before - 1);
  r = await api('PUT', `/leaves/${lId}/cancel`, { token: emp }); t('employee cancels approved future leave', r.status === 200);
  t('balance restored after cancel', (await api('GET', '/leaves/my', { token: emp })).json.balance.casual === before);
  t('cancelling twice rejected', (await api('PUT', `/leaves/${lId}/cancel`, { token: emp })).status === 400);
  t('balance not restored twice', (await api('GET', '/leaves/my', { token: emp })).json.balance.casual === before);
  r = await api('POST', '/leaves', { token: emp, body: { leaveType: 'Sick', startDate: futureWeekday(60), endDate: futureWeekday(60), reason: 'To be rejected' } });
  r = await api('PUT', `/leaves/${r.json.data._id}/status`, { token: admin, body: { status: 'Rejected', remarks: 'Not possible now' } }); t('admin rejects with remarks + audit trail', r.status === 200 && r.json.data.history.length === 2);
  t('manager leave list limited to team', (await api('GET', '/leaves?limit=100', { token: mgr })).json.data.every((l) => ['Arjun', 'Neha', 'Karan', 'Sneha', 'Vikram'].includes(l.employee.user.name.split(' ')[0])));
  t('leave stats', (await api('GET', '/leaves/stats', { token: admin })).json.data.status.Pending >= 1);

  // payroll
  r = await api('GET', '/payroll?limit=5', { token: admin }); t('admin payroll list + totals', r.status === 200 && r.json.totals.count >= 45);
  const now = new Date(); const m = now.getUTCMonth() + 1; const y = now.getUTCFullYear();
  r = await api('POST', '/payroll/generate', { token: admin, body: { month: m, year: y } }); t('payroll generated for current month', r.status === 201 && r.json.data.created >= 14, JSON.stringify(r.json));
  r = await api('POST', '/payroll/generate', { token: admin, body: { month: m, year: y } }); t('duplicate payroll prevented', r.json.data.created === 0 && r.json.data.skipped.length >= 14);
  t('future month rejected', (await api('POST', '/payroll/generate', { token: admin, body: { month: 12, year: y + 1 } })).status === 400);
  t('employee cannot generate payroll (403)', (await api('POST', '/payroll/generate', { token: emp, body: { month: m, year: y } })).status === 403);
  const mine = (await api('GET', '/payroll/my', { token: emp })).json.data; t('employee sees own payroll', mine.length >= 4);
  const p = mine[0]; t('gross/net calculation correct', Math.abs(p.gross - (p.basic + p.hra + p.allowances + p.bonus)) < 0.01 && Math.abs(p.net - (p.gross - p.deductions)) < 0.01);
  const other = (await api('GET', '/payroll/my', { token: emp2 })).json.data[0];
  t("employee cannot open someone else's payroll (403)", (await api('GET', `/payroll/${other._id}`, { token: emp })).status === 403);
  t("employee cannot download someone else's slip (403)", (await api('GET', `/payroll/${other._id}/slip`, { token: emp })).status === 403);
  t('manager cannot open employee payroll (403)', (await api('GET', `/payroll/${p._id}`, { token: mgr })).status === 403);
  r = await api('GET', `/payroll/${p._id}/slip`, { token: emp }); t('salary slip PDF downloads', r.status === 200 && r.type.includes('pdf'));
  const cur = (await api('GET', `/payroll?month=${m}&year=${y}&limit=50`, { token: admin })).json.data.find((x) => x.status === 'Pending');
  r = await api('PUT', `/payroll/${cur._id}`, { token: admin, body: { bonus: 1000, deductions: 500 } }); t('pending payroll editable + recalculated', r.status === 200 && Math.abs(r.json.data.net - (r.json.data.gross - 500)) < 0.01);
  t('mark paid', (await api('PUT', `/payroll/${cur._id}`, { token: admin, body: { status: 'Paid' } })).json.data.status === 'Paid');
  t('paid payroll locked (409)', (await api('PUT', `/payroll/${cur._id}`, { token: admin, body: { bonus: 5 } })).status === 409);

  // dashboards + notifications
  r = await api('GET', '/dashboard/admin', { token: admin }); t('admin dashboard data', r.status === 200 && r.json.data.stats.totalEmployees >= 15 && r.json.data.attendanceTrend.length === 6 && r.json.data.departmentDistribution.length >= 4, JSON.stringify(r.json).slice(0, 200));
  r = await api('GET', '/dashboard/manager', { token: mgr }); t('manager dashboard data', r.status === 200 && r.json.data.stats.teamSize === 5 && r.json.data.teamAttendance.length > 0);
  r = await api('GET', '/dashboard/employee', { token: emp }); t('employee dashboard data', r.status === 200 && r.json.data.profile.employeeId && r.json.data.leaveBalance);
  t('analytics (admin)', (await api('GET', '/dashboard/analytics', { token: admin })).status === 200);
  t('manager blocked from admin dashboard (403)', (await api('GET', '/dashboard/admin', { token: mgr })).status === 403);
  r = await api('GET', '/notifications', { token: emp }); t('notifications list + unread count', r.status === 200 && r.json.unreadCount >= 1);
  t('mark one read', (await api('PUT', `/notifications/${r.json.data[0]._id}/read`, { token: emp })).json.data.isRead === true);
  t('mark all read', (await api('GET', '/notifications', { token: (await (async () => { await api('PUT', '/notifications/read-all', { token: emp }); return emp; })()) })).json.unreadCount === 0);
  t('announcement (admin)', (await api('POST', '/notifications/announcements', { token: admin, body: { title: 'E2E notice', message: 'Hello everyone', audience: 'ALL' } })).status === 201);
  t('employee cannot announce (403)', (await api('POST', '/notifications/announcements', { token: emp, body: { title: 'Nope', message: 'Nope' } })).status === 403);

  // password reset
  r = await api('POST', '/auth/forgot-password', { body: { email: 'neha.kapoor@peoplepulse.com' } });
  const token = r.json.devResetLink?.split('/').pop(); t('forgot password returns dev link', !!token);
  t('reset password works', (await api('POST', `/auth/reset-password/${token}`, { body: { password: 'Employee@123' } })).status === 200);
  t('reset token is single use', (await api('POST', `/auth/reset-password/${token}`, { body: { password: 'Employee@123' } })).status === 400);
  t('change password wrong current rejected', (await api('PUT', '/auth/change-password', { token: emp, body: { currentPassword: 'nope', newPassword: 'Employee@123' } })).status === 400);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
