const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/departmentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');

const rules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Department name must be 2-80 characters'),
  body('description').optional().trim().isLength({ max: 300 }).withMessage('Description is too long (max 300)'),
  body('manager').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid manager'),
  body('status').optional().isIn(['Active', 'Inactive']).withMessage('Invalid status'),
];

router.use(protect);
router.get('/', c.list);
router.post('/', authorize('ADMIN'), rules, validate, c.create);
router.get('/:id', authorize('ADMIN'), [v.idParam()], validate, c.getOne);
router.put('/:id', authorize('ADMIN'), [v.idParam(), ...rules], validate, c.update);
router.delete('/:id', authorize('ADMIN'), [v.idParam()], validate, c.remove);

module.exports = router;
