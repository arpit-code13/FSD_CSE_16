# Database Schema (MongoDB + Mongoose)

Seven collections. Names/emails live only in `users`; HR data lives in `employees` (no duplication).
Dates without a time (attendance date, leave dates) are stored as `YYYY-MM-DD` strings in the configured timezone so day comparisons never shift with UTC.
Money is stored as `Number` rounded to 2 decimals by `utils/money.js` (`round2`).

| Collection | Key fields | Constraints / indexes |
|---|---|---|
| **users** | name, email, password (bcrypt hash, `select:false`), role (`ADMIN`/`MANAGER`/`EMPLOYEE`), isActive, lastLogin, passwordResetToken (sha256), passwordResetExpires | unique `email`, index `role` |
| **employees** | user→users, employeeId (`PP-0001`), phone, gender, address, avatar, department→departments, designation, manager→employees, joiningDate, status (`Active/Probation/Inactive/Terminated`), salary{basic,hra,allowances,bonus,deductions}, leaveBalance{casual,sick,earned} | unique `user`, unique `employeeId`, index `department`, `manager`, `status`; salary and balances `min: 0` |
| **departments** | name, description, manager→employees, status | unique `name` |
| **attendance** | employee→employees, date, checkIn, checkOut, workingHours, status (`Present/Half Day`), isLate | **unique (employee, date)** prevents duplicate records, index `date` |
| **leaves** | employee→employees, leaveType (`Casual/Sick/Earned`), startDate, endDate, days (weekdays), reason, status (`Pending/Approved/Rejected/Cancelled`), remarks, reviewedBy→users, reviewedAt, balanceDeducted, history[{action,by,remarks,at}] | index (employee, startDate, endDate), `status`; `balanceDeducted` stops double deduction/refund; `history` is the audit trail |
| **payroll** | employee→employees, month, year, basic, hra, allowances, bonus, deductions, gross, net, status (`Pending/Paid`), paidOn, remarks, generatedBy→users | **unique (employee, month, year)** prevents duplicate payroll |
| **notifications** | user→users, title, message, type (`LEAVE/PAYROLL/ANNOUNCEMENT/SYSTEM/GENERAL`), link, isRead | index (user, isRead, createdAt) |

All collections have `createdAt` / `updatedAt` (Mongoose `timestamps`).

## Business rules enforced in code
- **Payroll:** `gross = basic + hra + allowances + bonus`, `net = gross − deductions`; negative net is rejected; Paid records are locked.
- **Attendance:** late if check-in is after `OFFICE_START + LATE_GRACE_MINUTES`; checkout under `HALF_DAY_HOURS` marks *Half Day*; an unfinished check-in younger than 20 h can be closed after midnight (overnight shifts).
- **Leave:** weekends excluded from `days`; no overlap with Pending/Approved leave; pending + requested days must fit the balance; the balance is deducted atomically **only on approval**, restored once on cancellation of approved future leave.
