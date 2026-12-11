const Ticket = require('../models/Ticket');
const { getCache, setCache } = require('../services/redisService');

const DASHBOARD_CACHE_TTL = 300; // 5 minutes

/**
 * GET /api/dashboard/stats
 * Return ticket counts, priority distribution, status distribution, and recent tickets.
 * Cached in Redis and invalidated whenever tickets are modified.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const isStaff = ['agent', 'admin'].includes(req.user.role);
    const scope = isStaff ? 'all' : `user:${req.user._id}`;
    const cacheKey = `dashboard:stats:${scope}`;

    const cachedStats = await getCache(cacheKey);
    if (cachedStats) {
      return res.status(200).json({
        success: true,
        cached: true,
        stats: cachedStats
      });
    }

    const matchStage = isStaff ? {} : { user: req.user._id };

    const [statusCounts, priorityCounts, recentTickets] = await Promise.all([
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: '$priority', count: { $sum: 1 } } }
      ]),
      Ticket.find(matchStage)
        .populate('user', 'name email')
        .populate('assignedAgent', 'name email')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    const byStatus = {
      Open: 0,
      'In Progress': 0,
      Resolved: 0,
      Closed: 0
    };
    for (const item of statusCounts) {
      if (Object.prototype.hasOwnProperty.call(byStatus, item._id)) {
        byStatus[item._id] = item.count;
      }
    }

    const byPriority = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0
    };
    for (const item of priorityCounts) {
      if (Object.prototype.hasOwnProperty.call(byPriority, item._id)) {
        byPriority[item._id] = item.count;
      }
    }

    const totalTickets =
      byStatus.Open + byStatus['In Progress'] + byStatus.Resolved + byStatus.Closed;

    const stats = {
      totalTickets,
      openTickets: byStatus.Open,
      inProgressTickets: byStatus['In Progress'],
      resolvedTickets: byStatus.Resolved,
      closedTickets: byStatus.Closed,
      byStatus,
      byPriority,
      recentTickets
    };

    await setCache(cacheKey, stats, DASHBOARD_CACHE_TTL);

    return res.status(200).json({
      success: true,
      cached: false,
      stats
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats
};
