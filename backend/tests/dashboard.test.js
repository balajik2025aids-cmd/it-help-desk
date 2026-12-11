const request = require('supertest');
const app = require('../app');
const redisService = require('../services/redisService');

jest.mock('../services/redisService');

describe('Dashboard API (/api/dashboard)', () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    jest.clearAllMocks();
    redisService.getCache.mockResolvedValue(null);
    redisService.setCache.mockResolvedValue(true);
    redisService.deleteCacheByPattern.mockResolvedValue(true);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Dash Admin',
      email: 'dashadmin@test.com',
      password: 'Password123!',
      role: 'admin'
    });
    adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Dash User',
      email: 'dashuser@test.com',
      password: 'Password123!',
      role: 'user'
    });
    userToken = userRes.body.token;
  });

  it('should compute dashboard statistics and store them in Redis cache', async () => {
    const t1 = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        issueTitle: 'Issue 1',
        issueDescription: 'Description for critical network issue 1.',
        category: 'Network',
        priority: 'Critical'
      });

    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        issueTitle: 'Issue 2',
        issueDescription: 'Description for low priority software issue 2.',
        category: 'Software',
        priority: 'Low'
      });

    await request(app)
      .patch(`/api/tickets/${t1.body.ticket._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved', resolutionNotes: 'Fixed' });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.cached).toBe(false);
    expect(res.body.stats.totalTickets).toBe(2);
    expect(res.body.stats.openTickets).toBe(1);
    expect(res.body.stats.resolvedTickets).toBe(1);
    expect(res.body.stats.byPriority.Critical).toBe(1);
    expect(res.body.stats.byPriority.Low).toBe(1);
    expect(res.body.stats.recentTickets).toHaveLength(2);
    expect(redisService.setCache).toHaveBeenCalledWith(
      'dashboard:stats:all',
      expect.objectContaining({ totalTickets: 2 }),
      300
    );
  });

  it('should return cached dashboard stats on Redis cache hit', async () => {
    redisService.getCache.mockResolvedValue({
      totalTickets: 5,
      openTickets: 2,
      inProgressTickets: 1,
      resolvedTickets: 2,
      closedTickets: 0,
      byStatus: { Open: 2, 'In Progress': 1, Resolved: 2, Closed: 0 },
      byPriority: { Low: 1, Medium: 2, High: 1, Critical: 1 },
      recentTickets: []
    });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.cached).toBe(true);
    expect(res.body.stats.totalTickets).toBe(5);
    expect(redisService.setCache).not.toHaveBeenCalled();
  });
});
