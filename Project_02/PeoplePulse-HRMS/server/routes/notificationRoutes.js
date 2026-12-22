const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/notificationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');

router.use(protect);
router.get('/', c.list);
router.put('/read-all', c.markAllRead);
router.post('/announcements', authorize('ADMIN'), [body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'), body('message').trim().isLength({ min: 3, max: 500 }).withMessage('Message must be 3-500 characters'), body('audience').optional().isIn(['ALL', 'MANAGER', 'EMPLOYEE']).withMessage('Invalid audience')], validate, c.announce);
router.put('/:id/read', [v.idParam()], validate, c.markRead);

module.exports = router;
