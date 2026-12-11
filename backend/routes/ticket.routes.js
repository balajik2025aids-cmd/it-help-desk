const express = require('express');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  updateTicketStatus,
  assignTicket
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequiredFields } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', validateRequiredFields(['issueTitle', 'issueDescription']), createTicket);
router.get('/', getTickets);
router.get('/:id', getTicketById);
router.put('/:id', updateTicket);
router.delete('/:id', deleteTicket);
router.patch(
  '/:id/status',
  authorize('agent', 'admin'),
  validateRequiredFields(['status']),
  updateTicketStatus
);
router.patch('/:id/assign', authorize('admin'), assignTicket);

module.exports = router;
