const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');
const { LEAVE_TYPES } = require('../utils/constants');

router.use(protect);
router.post('/', authorize('EMPLOYEE', 'MANAGER'), [
  body('leaveType').isIn(LEAVE_TYPES).withMessage('Select a valid leave type'),
  body('startDate').isISO8601({ strict: true }).withMessage('Start date is required'),
  body('endDate').isISO8601({ strict: true }).withMessage('End date is required'),
  body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Reason must be 5-500 characters'),
], validate, c.apply);
router.get('/my', authorize('EMPLOYEE', 'MANAGER'), c.my);
router.get('/stats', authorize('ADMIN', 'MANAGER'), c.stats);
router.get('/', authorize('ADMIN', 'MANAGER'), c.list);
router.put('/balance/:employeeId', authorize('ADMIN'), [v.idParam('employeeId'), ...['casual', 'sick', 'earned'].map((k) => body(k).optional().isFloat({ min: 0, max: 365 }).withMessage(`${k} balance must be between 0 and 365`))], validate, c.setBalance);
router.put('/:id/status', authorize('ADMIN', 'MANAGER'), [v.idParam(), body('status').isIn(['Approved', 'Rejected']).withMessage('Status must be Approved or Rejected'),
  body('remarks').if(body('status').equals('Rejected')).trim().isLength({ min: 3, max: 300 }).withMessage('Please provide remarks when rejecting a request')], validate, c.updateStatus);
router.put('/:id/cancel', authorize('EMPLOYEE', 'MANAGER'), [v.idParam()], validate, c.cancel);

module.exports = router;
