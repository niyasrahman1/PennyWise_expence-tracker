const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  listSavings,
  createSaving,
  updateSaving,
  deleteSaving,
} = require('../controllers/savingController');
const { createSavingSchema, updateSavingSchema } = require('../utils/savingValidation');

const router = express.Router();

router.use(protect);
router.get('/', listSavings);
router.post('/', validate(createSavingSchema), createSaving);
router.put('/:id', validate(updateSavingSchema), updateSaving);
router.delete('/:id', deleteSaving);

module.exports = router;
