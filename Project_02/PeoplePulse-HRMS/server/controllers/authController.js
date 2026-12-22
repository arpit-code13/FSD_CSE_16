const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const nextEmployeeId = require('../utils/employeeId');
const { notifyMany } = require('../utils/notify');

const sign = (id) => jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');

async function userPayload(user) {
  const emp = await Employee.findOne({ user: user._id }).populate('department', 'name');
  return {
    id: user._id, name: user.name, email: user.email, role: user.role,
    employee: emp ? { id: emp._id, employeeId: emp.employeeId, designation: emp.designation, avatar: emp.avatar, department: emp.department ? { id: emp.department._id, name: emp.department.name } : null } : null,
  };
}

// Public registration ALWAYS creates an EMPLOYEE. Role in the body is ignored, so nobody can self-register as ADMIN.
exports.register = asyncHandler(async (req, res) => {
  if (!config.allowPublicRegistration) throw new ApiError(403, 'Public registration is disabled. Please contact HR.');
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password, role: 'EMPLOYEE' });
  try {
    await Employee.create({ user: user._id, employeeId: await nextEmployeeId(), designation: 'New Joiner', status: 'Probation' });
  } catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
  const admins = await User.find({ role: 'ADMIN', isActive: true }).distinct('_id');
  notifyMany(admins, 'New registration', `${name} has registered. Assign a department and salary details.`, 'SYSTEM', '/employees');
  res.status(201).json({ success: true, message: 'Account created successfully', data: { token: sign(user._id), user: await userPayload(user) } });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Your account is deactivated. Please contact HR.');
  user.lastLogin = new Date();
  await user.save();
  res.json({ success: true, message: 'Login successful', data: { token: sign(user._id), user: await userPayload(user) } });
});

// JWTs are stateless and kept by the client; logout is handled by the client discarding the token.
exports.logout = (req, res) => res.json({ success: true, message: 'Logged out successfully' });

exports.me = asyncHandler(async (req, res) => res.json({ success: true, data: await userPayload(req.user) }));

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});

// No email service is configured. In development the reset link is returned in the response;
// in production it is only written to the server log (plug in an email provider to send it).
exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email, isActive: true });
  const out = { success: true, message: 'If an account exists for this email, a reset link has been generated.' };
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = hash(token);
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const link = `${config.clientUrls[0]}/reset-password/${token}`;
    if (config.env === 'production') console.log(`[password-reset] link generated for ${user.email} (email delivery not configured)`);
    else out.devResetLink = link;
  }
  res.json(out);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ passwordResetToken: hash(req.params.token), passwordResetExpires: { $gt: new Date() } }).select('+passwordResetToken +passwordResetExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password reset successfully. You can now log in.' });
});
