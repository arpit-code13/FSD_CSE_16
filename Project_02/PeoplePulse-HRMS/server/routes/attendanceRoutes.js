const router = require('express').Router();
const c = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
// Employees and managers record their own attendance. HR admins are not attendance-tracked.
router.post('/checkin', authorize('EMPLOYEE', 'MANAGER'), c.checkIn);
router.post('/checkout', authorize('EMPLOYEE', 'MANAGER'), c.checkOut);
router.get('/today', authorize('EMPLOYEE', 'MANAGER'), c.today);
router.get('/my', authorize('EMPLOYEE', 'MANAGER'), c.my);
router.get('/daily', authorize('ADMIN', 'MANAGER'), c.daily);
router.get('/reports', authorize('ADMIN', 'MANAGER'), c.reports);
router.get('/', authorize('ADMIN', 'MANAGER'), c.list);

module.exports = router;
