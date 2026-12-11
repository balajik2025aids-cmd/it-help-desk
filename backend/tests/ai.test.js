const request = require('supertest');
const app = require('../app');
const KnowledgeBase = require('../models/KnowledgeBase');
const { loadLocalKnowledgeBase, rankDocuments } = require('../services/ragService');
const geminiService = require('../services/geminiService');
const redisService = require('../services/redisService');

jest.mock('../services/geminiService');
jest.mock('../services/redisService');

describe('AI RAG Troubleshooting API (/api/ai)', () => {
  let userToken;

  beforeEach(async () => {
    jest.clearAllMocks();

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'AI Tester',
      email: 'aitester@test.com',
      password: 'Password123!'
    });
    userToken = regRes.body.token;

    const localDocs = loadLocalKnowledgeBase();
    await KnowledgeBase.insertMany(localDocs);

    redisService.getCache.mockResolvedValue(null);
    redisService.setCache.mockResolvedValue(true);
  });

  it('should retrieve top relevant documents using RAG similarity', async () => {
    const docs = await KnowledgeBase.find().lean();
    const results = rankDocuments('My Wi-Fi wireless internet keeps disconnecting', docs, 3);

    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThanOrEqual(3);
    expect(results[0].title).toMatch(/Wi-Fi/i);
  });

  it('should answer user query with retrieved docs and Gemini API on cache miss', async () => {
    geminiService.generateTroubleshootingAnswer.mockResolvedValue(
      '1. Forget the Wi-Fi network and reconnect.\n2. Run ipconfig /flushdns.\nSource: Wi-Fi Connection Problems Troubleshooting Guide'
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'My laptop wifi keeps disconnecting with no internet' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.matched).toBe(true);
    expect(res.body.cached).toBe(false);
    expect(res.body.sources.length).toBeGreaterThan(0);
    expect(res.body.sources[0].title).toMatch(/Wi-Fi/i);
    expect(geminiService.generateTroubleshootingAnswer).toHaveBeenCalledTimes(1);
    expect(redisService.setCache).toHaveBeenCalledTimes(1);
  });

  it('should return cached response on Redis cache hit without calling Gemini', async () => {
    redisService.getCache.mockResolvedValue({
      answer: 'Cached step-by-step Wi-Fi fix.',
      sources: [
        {
          title: 'Wi-Fi Connection Problems Troubleshooting Guide',
          category: 'Network',
          score: 0.75
        }
      ]
    });

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'wifi keeps disconnecting' });

    expect(res.statusCode).toBe(200);
    expect(res.body.cached).toBe(true);
    expect(res.body.answer).toBe('Cached step-by-step Wi-Fi fix.');
    expect(geminiService.generateTroubleshootingAnswer).not.toHaveBeenCalled();
  });

  it('should report no matching document found and skip Gemini when query is unrelated', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'How to bake sourdough bread in an oven?' });

    expect(res.statusCode).toBe(200);
    expect(res.body.matched).toBe(false);
    expect(res.body.sources).toEqual([]);
    expect(res.body.answer).toMatch(/No matching troubleshooting guide was found/i);
    expect(geminiService.generateTroubleshootingAnswer).not.toHaveBeenCalled();
  });

  it('should handle Gemini API failures gracefully', async () => {
    geminiService.generateTroubleshootingAnswer.mockRejectedValue(
      new Error('Gemini rate limit exceeded')
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Printer is offline and print queue is stuck' });

    expect(res.statusCode).toBe(502);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Gemini rate limit exceeded/i);
    expect(res.body.sources.length).toBeGreaterThan(0);
  });

  it('should return user chat history', async () => {
    geminiService.generateTroubleshootingAnswer.mockResolvedValue('Restart Print Spooler.');

    await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'printer not responding' });

    const historyRes = await request(app)
      .get('/api/ai/history')
      .set('Authorization', `Bearer ${userToken}`);

    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.body.history).toHaveLength(1);
    expect(historyRes.body.history[0].query).toBe('printer not responding');
  });
});
