const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Verifies the Bearer token, loads the user (must still be active) and their employee profile.
exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');
  let decoded;
  try { decoded = jwt.verify(token, config.jwtSecret); } catch { throw new ApiError(401, 'Your session is invalid or has expired. Please log in again.'); }
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw new ApiError(401, 'Account not found or deactivated.');
  req.user = user;
  req.employee = await Employee.findOne({ user: user._id });
  next();
});

// Role-based access control: authorize('ADMIN', 'MANAGER')
exports.authorize = (...roles) => (req, res, next) =>
  (roles.includes(req.user.role) ? next() : next(new ApiError(403, 'You do not have permission to perform this action.')));
