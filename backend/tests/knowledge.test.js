const request = require('supertest');
const app = require('../app');
const redisService = require('../services/redisService');

jest.mock('../services/redisService');

describe('Knowledge Base API (/api/knowledge)', () => {
  let userToken;
  let adminToken;

  beforeEach(async () => {
    jest.clearAllMocks();
    redisService.getCache.mockResolvedValue(null);
    redisService.setCache.mockResolvedValue(true);
    redisService.deleteCacheByPattern.mockResolvedValue(true);

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'KB User',
      email: 'kbuser@test.com',
      password: 'Password123!',
      role: 'user'
    });
    userToken = userRes.body.token;

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'KB Admin',
      email: 'kbadmin@test.com',
      password: 'Password123!',
      role: 'admin'
    });
    adminToken = adminRes.body.token;
  });

  it('should allow admin to add a knowledge base document', async () => {
    const res = await request(app)
      .post('/api/knowledge')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Printer Spooler Restart Guide',
        category: 'Hardware',
        tags: ['printer', 'spooler', 'offline'],
        content: 'How to fix a stuck printer queue in Windows.',
        steps: ['Open services.msc', 'Restart Print Spooler']
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.document.title).toBe('Printer Spooler Restart Guide');
    expect(redisService.deleteCacheByPattern).toHaveBeenCalledWith('kb:search:*');
  });

  it('should forbid regular user from adding a knowledge base document', async () => {
    const res = await request(app)
      .post('/api/knowledge')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Unauthorized Doc',
        content: 'Should not succeed'
      });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should retrieve all knowledge base documents', async () => {
    await request(app)
      .post('/api/knowledge')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Password Reset Steps',
        category: 'Account & Access',
        content: 'Reset password using SSPR portal.'
      });

    const res = await request(app)
      .get('/api/knowledge')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.documents[0].title).toBe('Password Reset Steps');
  });

  it('should search relevant documents and return 400 when query is missing', async () => {
    await request(app)
      .post('/api/knowledge')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Printer Offline Fix',
        category: 'Hardware',
        tags: ['printer', 'offline'],
        content: 'Restart print spooler and check cables.'
      });

    const badRes = await request(app)
      .get('/api/knowledge/search')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badRes.statusCode).toBe(400);

    const searchRes = await request(app)
      .get('/api/knowledge/search?q=printer offline')
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.documents.length).toBeGreaterThan(0);
    expect(searchRes.body.documents[0].title).toBe('Printer Offline Fix');
  });
});
