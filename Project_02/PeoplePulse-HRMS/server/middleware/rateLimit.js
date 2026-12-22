const rateLimit = require('express-rate-limit');

const base = { windowMs: 15 * 60 * 1000, standardHeaders: true, legacyHeaders: false };
exports.authLimiter = rateLimit({ ...base, limit: 30, message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' } });
exports.apiLimiter = rateLimit({ ...base, limit: 2000, message: { success: false, message: 'Too many requests. Please slow down.' } });
