# API Documentation

Base URL: `http://localhost:5000/api` · Auth: `Authorization: Bearer <JWT>` (from `/auth/login`).
Responses: `{ "success": true, "data": …, "pagination"?: {page,limit,total,pages} }` or `{ "success": false, "message": "…", "errors"?: [{field,message}] }`.
Status codes: 200 OK · 201 Created · 400 bad request · 401 not authenticated · 403 forbidden · 404 not found · 409 conflict/duplicate · 422 validation failed · 429 rate limited · 500 server error.
Roles: **A** = ADMIN, **M** = MANAGER (own team only), **E** = EMPLOYEE.

## Auth
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | `{name,email,password}`. Always creates an EMPLOYEE (any `role` sent is ignored). Can be disabled with `ALLOW_PUBLIC_REGISTRATION=false` |
| POST | /auth/login | public | `{email,password}` → `{token,user}`. Rate limited |
| POST | /auth/logout | any | Client discards the token |
| GET | /auth/me | any | Current user + employee summary |
| PUT | /auth/change-password | any | `{currentPassword,newPassword}` |
| POST | /auth/forgot-password | public | `{email}`. Dev returns `devResetLink`; production only logs (no email provider configured) |
| POST | /auth/reset-password/:token | public | `{password}`, token valid 30 min, single use |

## Employees
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | /employees | A, M | `search, department, status, page, limit`. M sees only direct reports and no salary |
| GET | /employees/managers | A | People who can be a manager / department head |
| GET/PUT | /employees/me | all | Own profile; PUT edits name, phone, gender, address, avatar |
| GET | /employees/:id | A any · M team/self · E self | Salary only for A and the employee |
| POST | /employees | A | Creates user + employee with auto `PP-xxxx` ID |
| PUT | /employees/:id | A | Profile, role, status, salary, department, manager |
| DELETE | /employees/:id | A | Deactivates. `?permanent=true` deletes only if no history |

## Departments
| GET /departments | all | list with `employeeCount` |
|---|---|---|
| GET /departments/:id | A | includes employees |
| POST /departments · PUT /departments/:id | A | `{name,description,manager,status}` |
| DELETE /departments/:id | A | 409 while employees exist, unless `?reassignTo=<deptId>` |

## Attendance
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /attendance/checkin | E, M | 409 if already checked in today |
| POST | /attendance/checkout | E, M | 400 without an open check-in |
| GET | /attendance/today | E, M | Today's (or open overnight) record + config |
| GET | /attendance/my | E, M | `month, year` → records + summary |
| GET | /attendance/daily | A, M | `date, department, search, status, page` → status for every employee + counts |
| GET | /attendance | A, M | Raw records: `employee, department, from, to, late, page` |
| GET | /attendance/reports | A, M | `month, year, department` → per-employee monthly summary |

## Leaves
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /leaves | E, M | `{leaveType,startDate,endDate,reason}` |
| GET | /leaves/my | E, M | Own requests + `balance, used, pending` |
| GET | /leaves | A, M | `status, leaveType, department, employee, search, page` |
| GET | /leaves/stats | A, M | counts by status + approved days by type |
| PUT | /leaves/:id/status | A, M | `{status:"Approved"|"Rejected", remarks}` (remarks required on reject). No self-approval; M only for own team |
| PUT | /leaves/:id/cancel | owner | Pending, or approved future leave (balance restored once) |
| PUT | /leaves/balance/:employeeId | A | `{casual,sick,earned}` |

## Payroll
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | /payroll | A | `month, year, status, department, search, page` + totals |
| GET | /payroll/my | any | Own payroll history |
| POST | /payroll/generate | A | `{month,year,employeeIds?}`. Skips duplicates; no future months |
| PUT | /payroll/:id | A | Edit Pending amounts or `{status:"Paid"}`; Paid is locked |
| GET | /payroll/:id | A or owner | Others get 403 |
| GET | /payroll/:id/slip | A or owner | PDF download |

## Dashboard, Notifications, Settings
| GET /dashboard/admin · /dashboard/analytics | A | all values aggregated from MongoDB |
|---|---|---|
| GET /dashboard/manager | M | team stats, 7-day team chart, activity |
| GET /dashboard/employee | E, M | profile, today, balances, latest payroll |
| GET /notifications | all | `page, limit, unread=true` + `unreadCount` |
| PUT /notifications/:id/read · PUT /notifications/read-all | all | own notifications only |
| POST /notifications/announcements | A | `{title,message,audience: ALL|MANAGER|EMPLOYEE}` |
| GET /settings | A | read-only business configuration |
| GET /health | public | liveness check |

A Postman collection is in `docs/PeoplePulse.postman_collection.json` (run *Auth → Login* first; the token is saved to a collection variable automatically).
