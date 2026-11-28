const express = require('express');
const { deleteBudget, listBudgets, saveBudget } = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { createBudgetSchema } = require('../utils/budgetValidation');

const router = express.Router();

router.use(protect);
router.get('/', listBudgets);
router.post('/', validate(createBudgetSchema), saveBudget);
router.delete('/:id', deleteBudget);

module.exports = router;