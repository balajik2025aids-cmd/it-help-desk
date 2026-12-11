const express = require('express');
const {
  createDocument,
  getDocuments,
  searchDocuments,
  deleteDocument
} = require('../controllers/knowledgeController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequiredFields } = require('../middleware/validateMiddleware');

const router = express.Router();

// Search must be defined before parameterized routes
router.get('/search', protect, searchDocuments);
router.get('/', protect, getDocuments);
router.post(
  '/',
  protect,
  authorize('admin', 'agent'),
  validateRequiredFields(['title', 'content']),
  createDocument
);
router.delete('/:id', protect, authorize('admin', 'agent'), deleteDocument);

module.exports = router;
