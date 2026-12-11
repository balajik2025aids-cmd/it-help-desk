const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const { deleteCacheByPattern } = require('../services/redisService');

const invalidateDashboardCache = async () => {
  await deleteCacheByPattern('dashboard:stats:*');
};

const findTicketByIdentifier = async (id) => {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObjectId = await Ticket.findById(id)
      .populate('user', 'name email role')
      .populate('assignedAgent', 'name email role');
    if (byObjectId) return byObjectId;
  }

  return Ticket.findOne({ ticketId: id })
    .populate('user', 'name email role')
    .populate('assignedAgent', 'name email role');
};

/**
 * POST /api/tickets
 * Create a new support ticket.
 */
const createTicket = async (req, res, next) => {
  try {
    const {
      userName,
      email,
      issueTitle,
      issueDescription,
      category,
      priority
    } = req.body;

    const ticket = await Ticket.create({
      user: req.user._id,
      userName: (userName || req.user.name).trim(),
      email: (email || req.user.email).toLowerCase().trim(),
      issueTitle: issueTitle.trim(),
      issueDescription: issueDescription.trim(),
      category: category || 'Other',
      priority: priority || 'Medium'
    });

    await invalidateDashboardCache();

    const populated = await Ticket.findById(ticket._id)
      .populate('user', 'name email role')
      .populate('assignedAgent', 'name email role');

    return res.status(201).json({
      success: true,
      message: 'Support ticket created successfully',
      ticket: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tickets
 * List tickets (users see their own; agents and admins see all).
 */
const getTickets = async (req, res, next) => {
  try {
    const { status, priority, category, search, assignedToMe } = req.query;
    const filter = {};

    if (req.user.role === 'user') {
      filter.user = req.user._id;
    } else if (assignedToMe === 'true') {
      filter.assignedAgent = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { ticketId: regex },
        { issueTitle: regex },
        { issueDescription: regex },
        { userName: regex }
      ];
    }

    const tickets = await Ticket.find(filter)
      .populate('user', 'name email role')
      .populate('assignedAgent', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tickets/:id
 * Get a single ticket by Mongo _id or friendly ticketId.
 */
const getTicketById = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdentifier(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    const isOwner = ticket.user && ticket.user._id.toString() === req.user._id.toString();
    if (req.user.role === 'user' && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view your own tickets'
      });
    }

    return res.status(200).json({
      success: true,
      ticket
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tickets/:id
 * Update ticket details.
 */
const updateTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdentifier(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    const isOwner = ticket.user && ticket.user._id.toString() === req.user._id.toString();
    const isStaff = ['agent', 'admin'].includes(req.user.role);

    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to update this ticket'
      });
    }

    const { issueTitle, issueDescription, category, priority, status, resolutionNotes } = req.body;

    if (issueTitle !== undefined) ticket.issueTitle = issueTitle.trim();
    if (issueDescription !== undefined) ticket.issueDescription = issueDescription.trim();
    if (category !== undefined) ticket.category = category;
    if (priority !== undefined) ticket.priority = priority;

    if (isStaff) {
      if (status !== undefined) ticket.status = status;
      if (resolutionNotes !== undefined) ticket.resolutionNotes = resolutionNotes.trim();
    }

    await ticket.save();
    await invalidateDashboardCache();

    const updated = await findTicketByIdentifier(ticket._id);

    return res.status(200).json({
      success: true,
      message: 'Ticket updated successfully',
      ticket: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tickets/:id
 * Delete a ticket (admin or ticket owner).
 */
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdentifier(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    const isOwner = ticket.user && ticket.user._id.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only admins or the ticket creator can delete this ticket'
      });
    }

    await Ticket.findByIdAndDelete(ticket._id);
    await invalidateDashboardCache();

    return res.status(200).json({
      success: true,
      message: 'Ticket deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tickets/:id/status
 * Update ticket status and optional resolution notes (Agent / Admin).
 */
const updateTicketStatus = async (req, res, next) => {
  try {
    const { status, resolutionNotes } = req.body;
    const ticket = await findTicketByIdentifier(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    ticket.status = status;
    if (resolutionNotes !== undefined) {
      ticket.resolutionNotes = resolutionNotes.trim();
    }

    await ticket.save();
    await invalidateDashboardCache();

    const updated = await findTicketByIdentifier(ticket._id);

    return res.status(200).json({
      success: true,
      message: 'Ticket status updated successfully',
      ticket: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tickets/:id/assign
 * Assign ticket to an IT support agent (Admin only).
 */
const assignTicket = async (req, res, next) => {
  try {
    const { assignedAgent } = req.body;
    const ticket = await findTicketByIdentifier(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    if (!assignedAgent) {
      ticket.assignedAgent = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(assignedAgent)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid agent ID'
        });
      }

      const agentUser = await User.findById(assignedAgent);
      if (!agentUser || !['agent', 'admin'].includes(agentUser.role)) {
        return res.status(400).json({
          success: false,
          message: 'Assigned user must be a valid IT support agent or admin'
        });
      }

      ticket.assignedAgent = agentUser._id;
      if (ticket.status === 'Open') {
        ticket.status = 'In Progress';
      }
    }

    await ticket.save();
    await invalidateDashboardCache();

    const updated = await findTicketByIdentifier(ticket._id);

    return res.status(200).json({
      success: true,
      message: 'Ticket assigned successfully',
      ticket: updated
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  updateTicketStatus,
  assignTicket
};
