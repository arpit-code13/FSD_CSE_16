const Notification = require('../models/Notification');

const safe = (p) => p.catch((e) => console.error('Notification failed:', e.message));
exports.notify = (user, title, message, type = 'GENERAL', link) => safe(Notification.create({ user, title, message, type, link }));
exports.notifyMany = (users, title, message, type = 'GENERAL', link) => {
  const unique = [...new Set(users.filter(Boolean).map(String))];
  if (!unique.length) return Promise.resolve();
  return safe(Notification.insertMany(unique.map((user) => ({ user, title, message, type, link }))));
};
