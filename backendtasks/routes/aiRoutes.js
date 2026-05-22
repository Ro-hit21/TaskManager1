const express = require('express');
const router = express.Router();
const { getTaskBreakdown } = require('../controllers/aiController');
const authMiddleware = require('../middleware/auth');

// Apply auth middleware
router.use(authMiddleware);

// @route   POST /api/ai/breakdown
router.post('/breakdown', getTaskBreakdown);

module.exports = router;