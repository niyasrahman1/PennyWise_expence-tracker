const express = require('express');
const {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  createTransactionSchema,
  updateTransactionSchema,
} = require('../utils/transactionValidation');

const router = express.Router();

router.use(protect);
router.get('/', listTransactions);
router.post('/', validate(createTransactionSchema), createTransaction);
router.put('/:id', validate(updateTransactionSchema), updateTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;
