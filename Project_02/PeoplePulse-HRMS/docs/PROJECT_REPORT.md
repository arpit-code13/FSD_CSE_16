# PeoplePulse HRMS: Project Report

## 1. Problem statement
Small and mid-size organisations still track attendance, leave and salary in spreadsheets: data is scattered, approvals are slow and salary information is hard to protect. PeoplePulse centralises these workflows with role-based access.

## 2. Objectives
Manage employees and departments; record attendance; handle leave end to end; calculate payroll and issue salary slips; give each role a suitable dashboard; notify people about important events; keep data secure.

## 3. Architecture
```
React (Vite, Tailwind)  --HTTPS/JSON + JWT-->  Express API  --Mongoose-->  MongoDB Atlas
   pages → services/api.js        routes → middleware (auth, role, validate) → controllers → models
```
- **Routes** declare URL, validation rules and allowed roles. **Middleware** authenticates the JWT, authorises the role and returns validation errors. **Controllers** hold business rules. **Services** hold reusable logic (attendance summary, payroll maths, PDF). **Models** define the schema.
- The frontend keeps all API calls in `services/api.js`; pages use the `useFetch` hook for loading/error states and `AuthContext` for the session.

## 4. Roles and permissions
| Capability | Admin/HR | Manager | Employee |
|---|---|---|---|
| Manage employees, departments, salaries | ✔ | ✖ | ✖ |
| See employees | all | own team (no salary) | self |
| Attendance | all (view) | team (view) + own | own check-in/out |
| Leave | approve all, set balances | approve team | apply/cancel own |
| Payroll | generate, edit, pay, all slips | own slips | own slips |
| Announcements, analytics, settings | ✔ | ✖ | ✖ |

Security is enforced in the **backend** (`authorize()` per route plus ownership checks in controllers); the frontend only hides what a role cannot use.

## 5. Security measures
bcrypt password hashing; JWT secret from environment; passwords never returned (`select:false` + `toJSON`); Helmet headers; CORS allow-list; rate limiting; express-validator on all inputs; `$`-operator stripping (NoSQL injection); public registration can only create employees; deactivated users are rejected even with a valid token; salary and payroll ownership checks; production error messages hide internals; reset tokens are stored hashed, expire in 30 minutes and are single use.

## 6. Key algorithms (viva notes)
- **Late check-in:** `minutesOfDay(now) > officeStart + grace` in the configured timezone.
- **Working hours:** `(checkOut − checkIn)` in hours rounded to 2 decimals; below `HALF_DAY_HOURS` → *Half Day*.
- **Leave days:** count Mon–Fri between start and end (inclusive).
- **Atomic approval:** `findOneAndUpdate({_id, status:'Pending'})` claims the request so two approvers cannot both process it; then `findOneAndUpdate({balance >= days}, {$inc: -days})` deducts. If the balance is insufficient the claim is rolled back. `balanceDeducted` guarantees a single deduction and a single refund.
- **Payroll:** `gross = basic + HRA + allowances + bonus`, `net = gross − deductions`; the unique index `(employee, month, year)` makes duplicate generation impossible, even with concurrent requests.
- **Absent:** a past weekday with no attendance record and no approved leave.

## 7. Testing summary
- `server/tests/smoke.js`: 10 checks without a database.
- `server/tests/e2e.js`: 90 end-to-end API checks against a real MongoDB (auth, permissions, CRUD, attendance, leave balance logic, payroll, dashboards, notifications, password reset).
- All pages of all three roles were rendered against the live API in an automated browser-like (jsdom) test with no runtime errors; the production build succeeds.
- Not done: testing in real browsers on real devices, load testing, and testing against MongoDB Atlas itself (the logic is the same, but your first Atlas run is the final check).

## 8. Future enhancements
Email delivery for reset/notifications, file upload for avatars, holiday calendar, unpaid-leave deductions, payroll approval workflow, audit log for admin actions, httpOnly-cookie sessions, multi-factor authentication.
