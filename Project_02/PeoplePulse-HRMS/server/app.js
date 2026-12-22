const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
const sanitize = require('./utils/sanitize');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { protect, authorize } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => (!origin || config.clientUrls.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(sanitize);
if (config.env !== 'test') app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'PeoplePulse API is running', env: config.env, time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/departments', require('./routes/departmentRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/leaves', require('./routes/leaveRoutes'));
app.use('/api/payroll', require('./routes/payrollRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
// Read-only view of the active business configuration (ADMIN).
app.get('/api/settings', protect, authorize('ADMIN'), (req, res) => res.json({
  success: true,
  data: { timezone: config.timezone, officeStart: config.officeStart, lateGraceMinutes: config.lateGraceMinutes, halfDayHours: config.halfDayHours, allowPublicRegistration: config.allowPublicRegistration, allowPastLeave: config.allowPastLeave, defaultLeaveBalance: config.defaultLeaveBalance },
}));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
