const router = require('express').Router();
const { body, query } = require('express-validator');
const c = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');
const { EMPLOYEE_STATUSES } = require('../utils/constants');

const common = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  v.email(),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s()]{7,15}$/).withMessage('Enter a valid phone number'),
  body('gender').optional({ values: 'falsy' }).isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
  body('status').optional().isIn(EMPLOYEE_STATUSES).withMessage('Invalid employment status'),
  body('role').optional().isIn(['ADMIN', 'MANAGER', 'EMPLOYEE']).withMessage('Invalid role'),
  body('department').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid department'),
  body('manager').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid manager'),
  body('joiningDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid joining date'),
  ...['basic', 'hra', 'allowances', 'bonus', 'deductions'].map((f) => v.optMoney(`salary.${f}`)),
];

router.use(protect);
router.get('/me', c.me);
router.put('/me', [body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'), body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s()]{7,15}$/).withMessage('Enter a valid phone number'), body('gender').optional({ values: 'falsy' }).isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'), body('avatar').optional({ values: 'falsy' }).isURL().withMessage('Profile picture must be a valid URL')], validate, c.updateMe);
router.get('/managers', authorize('ADMIN'), c.managers);
router.get('/', authorize('ADMIN', 'MANAGER'), [query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 100 })], validate, c.list);
router.post('/', authorize('ADMIN'), [...common, v.password(), body('avatar').optional({ values: 'falsy' }).isURL().withMessage('Profile picture must be a valid URL')], validate, c.create);
router.get('/:id', [v.idParam()], validate, c.getOne);
router.put('/:id', authorize('ADMIN'), [v.idParam(), ...common, body('password').optional({ values: 'falsy' }).isLength({ min: 8 }).withMessage('Password must be at least 8 characters')], validate, c.update);
router.delete('/:id', authorize('ADMIN'), [v.idParam()], validate, c.remove);

module.exports = router;
