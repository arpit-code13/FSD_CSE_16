const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/admin', authorize('ADMIN'), c.admin);
router.get('/analytics', authorize('ADMIN'), c.analytics);
router.get('/manager', authorize('MANAGER'), c.manager);
router.get('/employee', authorize('EMPLOYEE', 'MANAGER'), c.employee);

module.exports = router;
