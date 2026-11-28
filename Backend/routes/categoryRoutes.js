const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const categories = require('../utils/categories');

const router = express.Router();

router.use(protect);
router.get('/', (req, res) => res.json({ categories }));

module.exports = router;