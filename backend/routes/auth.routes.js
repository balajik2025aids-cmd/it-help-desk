const express = require('express');
const { register, login, getMe, getAgents } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequiredFields } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/register', validateRequiredFields(['name', 'email', 'password']), register);
router.post('/login', validateRequiredFields(['email', 'password']), login);
router.get('/me', protect, getMe);
router.get('/agents', protect, authorize('admin', 'agent'), getAgents);

module.exports = router;
