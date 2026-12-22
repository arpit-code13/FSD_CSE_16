const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/payrollController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');

router.use(protect);
router.get('/my', authorize('EMPLOYEE', 'MANAGER', 'ADMIN'), c.my);
router.get('/', authorize('ADMIN'), c.list);
router.post('/generate', authorize('ADMIN'), [body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be 1-12'), body('year').isInt({ min: 2000, max: 2100 }).withMessage('Enter a valid year'), body('employeeIds').optional().isArray().withMessage('employeeIds must be an array')], validate, c.generate);
// Ownership / role check for the next two routes happens inside the controller.
router.get('/:id/slip', [v.idParam()], validate, c.slip);
router.get('/:id', [v.idParam()], validate, c.getOne);
router.put('/:id', authorize('ADMIN'), [v.idParam(), ...['basic', 'hra', 'allowances', 'bonus', 'deductions'].map((f) => v.optMoney(f)), body('status').optional().isIn(['Pending', 'Paid']).withMessage('Invalid status')], validate, c.update);

module.exports = router;
