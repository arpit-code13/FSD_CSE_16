require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  // All "today" / "late" calculations use this one timezone (IANA name).
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  officeStart: process.env.OFFICE_START || '09:30',
  lateGraceMinutes: Number(process.env.LATE_GRACE_MINUTES ?? 15),
  halfDayHours: Number(process.env.HALF_DAY_HOURS ?? 4),
  allowPublicRegistration: process.env.ALLOW_PUBLIC_REGISTRATION !== 'false',
  allowPastLeave: process.env.ALLOW_PAST_LEAVE === 'true',
  defaultLeaveBalance: { casual: 12, sick: 10, earned: 15 },
};

config.validate = () => {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
  if (config.env === 'production' && config.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters in production.');
};

module.exports = config;
