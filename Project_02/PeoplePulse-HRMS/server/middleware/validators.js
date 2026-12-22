const { body, param } = require('express-validator');

exports.password = (field = 'password') =>
  body(field)
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter')
    .matches(/\d/).withMessage('Password must contain at least one number');

exports.email = (field = 'email') => body(field).trim().toLowerCase().isEmail().withMessage('A valid email is required');
exports.idParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');
exports.optMoney = (field) => body(field).optional({ values: 'falsy' }).isFloat({ min: 0, max: 100000000 }).withMessage(`${field} must be a non-negative number`).toFloat();
