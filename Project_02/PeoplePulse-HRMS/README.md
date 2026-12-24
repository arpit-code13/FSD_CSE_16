# 🚀 Project 02 – PeoplePulse HRMS

A Human Resource Management System (HRMS) designed to manage employee records, HR operations, and administrative activities.

## 📌 Project Information

| Field | Details |
|---|---|
| **Project Name** | PeoplePulse HRMS |
| **Project Number** | Project 02 |
| **Developed By** | Arpit Maurya |
| **Roll Number** | 2500320100288 |
| **Class** | CSE-16 |
| **Technology** | MERN Stack |

## 🌐 Live Project Links

| Component | Link |
|---|---|
| **Frontend (Vercel)** | [Open Live Project](https://peoplepulse-hrms-jade.vercel.app/) |
| **Backend API (Render)** | [Open Backend API](https://peoplepulse-hrms-api.onrender.com) |

## 🔐 Demo HR Admin Login

Use the following credentials to explore the HR Admin dashboard:

| Field | Credentials |
|---|---|
| **Email / Username** | Use the configured demo admin email |
| **Password** | `arpit@123` |

**Note:** You can also create a new account if you want to explore the application with a separate account.

## 👨‍💻 About the Project

PeoplePulse HRMS is a web-based application developed to simplify HR management activities through a user-friendly interface and backend API integration.

---
**Developed by Arpit Maurya | CSE-16 | Project 02**

# PeoplePulse HRMS
**Smarter People Management. Simplified Workflows.**

A full-stack Human Resource Management System (MERN) with three role-based experiences: **Admin / HR**, **Manager** and **Employee**. It covers employees, departments, attendance, leave, payroll, dashboards, reports, analytics and in-app notifications.

## 1. Features
| Module | Highlights |
|---|---|
| Auth | JWT login, bcrypt hashing, public registration (employee only, can be switched off), forgot/reset password, change password, active/inactive accounts, rate-limited auth endpoints |
| Employees | CRUD, auto IDs (`PP-0001`), search, department/status filters, pagination, profile pages, deactivate or (when no history) delete, salary only visible to HR and the employee |
| Departments | CRUD, department head, employee counts, view members, safe delete with reassignment |
| Attendance | Check-in/out, late and half-day detection, duplicate prevention, overnight handling, daily overview, record log with filters, monthly reports with CSV export |
| Leave | Casual/Sick/Earned, overlap + balance checks, manager/HR approval with remarks, cancellation with balance restore, audit trail |
| Payroll | Salary structure, monthly generation (no duplicates), edit pending, mark paid, salary-slip page + PDF download |
| Dashboards | Separate Admin, Manager and Employee dashboards, all numbers aggregated from MongoDB; Analytics page |
| Notifications | Leave, payroll and HR announcements, unread count, mark one/all as read |

## 2. Tech stack
React 18, Vite, Tailwind CSS 3, React Router 6, Axios, Lucide React, Recharts, React Toastify, Context API · Node.js, Express 4, MongoDB, Mongoose 8, JWT, bcryptjs, express-validator, Helmet, CORS, express-rate-limit, PDFKit.

> `bcryptjs` (pure JavaScript, same algorithm and API as `bcrypt`) is used so installs work on every machine and on Render without native compilation. JWTs are sent in the `Authorization` header, so `cookie-parser` is not needed.

## 3. Folder structure
```
PeoplePulse-HRMS/
├── client/                 React + Vite app
│   └── src/ components/ pages/ layouts/ context/ hooks/ services/ utils/ assets/ App.jsx main.jsx
├── server/                 Express API
│   ├── config/ controllers/ middleware/ models/ routes/ services/ utils/ seed/ tests/
│   └── app.js server.js
├── docs/                   API, schema, ER diagram, report, Postman collection
├── render.yaml             Render blueprint (backend)
└── README.md
```

## 4. Prerequisites
Node.js 18+ (20+ recommended), npm, and a MongoDB database: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB.

## 5. Quick start
```bash
# 1) Backend
cd server
npm install
cp .env.example .env          # Windows: copy .env.example .env   then edit MONGO_URI and JWT_SECRET
npm run seed                  # demo data (safe to repeat)
npm run dev                   # http://localhost:5000

# 2) Frontend (new terminal)
cd client
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm run dev                   # http://localhost:5173
```

### MongoDB Atlas setup
1. Create a free cluster → **Database Access**: add a user with a password → **Network Access**: allow your IP (use `0.0.0.0/0` for Render).
2. **Connect → Drivers**: copy the string and put it in `server/.env`:
   `MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/peoplepulse?retryWrites=true&w=majority`
   (URL-encode special characters in the password.)

### Environment variables
| File | Variable | Purpose |
|---|---|---|
| server/.env | `MONGO_URI` **(required)** | MongoDB connection string |
| | `JWT_SECRET` **(required)** | Long random string. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| | `JWT_EXPIRES_IN` | default `7d` |
| | `CLIENT_URL` | Allowed frontend origin(s), comma separated (CORS) |
| | `PORT`, `NODE_ENV` | default `5000`, `development` |
| | `APP_TIMEZONE` | IANA timezone for "today", late marks, defaults to `Asia/Kolkata` |
| | `OFFICE_START`, `LATE_GRACE_MINUTES`, `HALF_DAY_HOURS` | `09:30`, `15`, `4` |
| | `ALLOW_PUBLIC_REGISTRATION`, `ALLOW_PAST_LEAVE` | `true`, `false` |
| client/.env | `VITE_API_URL` | Backend base URL (no `/api`) |
| | `VITE_SHOW_DEMO_LOGINS` | `false` hides the demo buttons on the login page |

**Timezone:** all server-side date logic (today's attendance, late detection, month boundaries) uses `APP_TIMEZONE`. Attendance dates are stored as `YYYY-MM-DD` strings in that timezone; times are stored as UTC instants and shown in the viewer's browser timezone.

## 6. Demo accounts (dummy data)
Seeded by `npm run seed` (also `npm run seed:reset` to wipe and recreate; refused in production).

| Role | Email | Password |
|---|---|---|
| Admin / HR | hr.admin@peoplepulse.com | `Admin@123` |
| Manager (Engineering, 5 reports) | rahul.verma@peoplepulse.com | `Manager@123` |
| Manager (Sales & Finance, 6 reports) | priya.nair@peoplepulse.com | `Manager@123` |
| Employee | arjun.mehta@peoplepulse.com | `Employee@123` |
| Other employees | neha.kapoor, karan.singh, sneha.iyer, vikram.joshi, isha.gupta, rohan.desai, meera.pillai, aditya.rao, divya.menon, sanjay.patel, pooja.reddy `@peoplepulse.com` | `Employee@123` |

The seed creates 4 departments, 15 users (1 admin, 2 managers, 12 employees), ~60 days of attendance, leave requests in every state, three months of paid payroll and notifications. Arjun has no check-in for today, so you can try **Check in** live. The current month's payroll is left ungenerated so you can demo **Generate payroll**.
Re-running the seed never duplicates data (users by email, attendance by employee+date, payroll by employee+month+year; leave and notifications only for people who have none).

## 7. Demo walkthrough (good for the viva)
1. **Employee** (Arjun): check in → apply for 2 days of casual leave.
2. **Manager** (Rahul): notification arrives → *Leave approvals* → approve. Arjun's casual balance drops only now.
3. **Admin**: dashboards, *Employees → Add*, *Attendance*, *Payroll → Generate payroll* → mark paid → open the salary slip and download the PDF.
4. **Employee**: sees the payroll notification and the slip. Try opening `/employees` as Arjun: you are redirected; calling the API directly returns `403`.

## 8. Testing
```bash
cd server
npm run test:smoke        # no database needed: routing, validation, auth guards
npm run seed:reset && npm start         # in one terminal
API_URL=http://localhost:5000 node tests/e2e.js    # in another: 90 end-to-end checks
```
`tests/e2e.js` covers login, registration rules, role permissions, employee/department CRUD, attendance flow, leave apply/approve/reject/cancel with balance checks, payroll calculation and slip access, dashboards and notifications. A Postman collection for manual testing is in `docs/PeoplePulse.postman_collection.json`.

## 9. Deployment
**Backend → Render:** New Web Service from your repo, root directory `server`, build `npm install`, start `npm start` (or use `render.yaml`). Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (32+ chars), `CLIENT_URL=https://<your-app>.vercel.app`. Health check: `/api/health`. Run `npm run seed` once locally against the Atlas URI to load demo data.
**Frontend → Vercel:** import the repo, root directory `client`, framework *Vite* (build `npm run build`, output `dist`), env `VITE_API_URL=https://<your-api>.onrender.com`. `client/vercel.json` already contains the React Router fallback. After the first deploy, put the final Vercel URL into `CLIENT_URL` on Render.
Render's free tier sleeps when idle, so the first request after a pause can take about 30 s.

## 10. Known limitations
- Password-reset emails are **not sent** (no mail provider). In development the reset link is shown on screen; in production it is only logged.
- Profile pictures are set by image URL, not file upload (initials are shown otherwise).
- The HR admin account is not attendance-tracked and cannot apply for leave; managers' leave requests go to HR.
- Payroll uses each employee's fixed salary structure; it does not auto-deduct for unpaid leave or absences.
- No public holiday calendar: only Saturdays and Sundays are non-working days.
- JWT is stored in `localStorage` (simple and cross-origin friendly; a production system might prefer httpOnly cookies).
