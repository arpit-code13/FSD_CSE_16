const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');

router.post('/register', authLimiter, [body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'), v.email(), v.password()], validate, c.register);
router.post('/login', authLimiter, [v.email(), body('password').notEmpty().withMessage('Password is required')], validate, c.login);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.put('/change-password', protect, [body('currentPassword').notEmpty().withMessage('Current password is required'), v.password('newPassword')], validate, c.changePassword);
router.post('/forgot-password', authLimiter, [v.email()], validate, c.forgotPassword);
router.post('/reset-password/:token', authLimiter, [v.password()], validate, c.resetPassword);

module.exports = router;
