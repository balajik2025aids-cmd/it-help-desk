const express = require('express');
const { chatWithAI, getChatHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequiredFields } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/chat', validateRequiredFields(['message']), chatWithAI);
router.get('/history', getChatHistory);

module.exports = router;
