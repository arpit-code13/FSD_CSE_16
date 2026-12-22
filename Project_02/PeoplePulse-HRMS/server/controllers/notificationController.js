const Notification = require('../models/Notification');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPage, meta } = require('../utils/pagination');
const { notifyMany } = require('../utils/notify');

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.isRead = false;
  const [rows, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ success: true, data: rows, unreadCount, pagination: meta(page, limit, total) });
});

exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isRead: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: n });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const r = await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read', data: { modified: r.modifiedCount } });
});

// ADMIN: broadcast an HR announcement to everyone (or one role).
exports.announce = asyncHandler(async (req, res) => {
  const { title, message, audience = 'ALL' } = req.body;
  const filter = { isActive: true };
  if (audience !== 'ALL') filter.role = audience;
  const users = await User.find(filter).distinct('_id');
  await notifyMany(users, title, message, 'ANNOUNCEMENT', '/notifications');
  res.status(201).json({ success: true, message: `Announcement sent to ${users.length} user(s)` });
});
