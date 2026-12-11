const request = require('supertest');
const app = require('../app');

describe('Authentication API (/api/auth)', () => {
  const sampleUser = {
    name: 'Test Employee',
    email: 'employee@example.com',
    password: 'Password123!'
  };

  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(sampleUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(sampleUser.email);
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  it('should fail registration when email already exists', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('should fail registration when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'missing@example.com' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Missing required field/i);
  });

  it('should login successfully with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleUser.email, password: sampleUser.password });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(sampleUser.email);
  });

  it('should reject login with invalid password', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleUser.email, password: 'WrongPassword!' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Invalid email or password/i);
  });

  it('should reject login with missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleUser.email });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should deny unauthorized access without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should forbid regular users from accessing agents list', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(sampleUser);

    const res = await request(app)
      .get('/api/auth/agents')
      .set('Authorization', `Bearer ${registerRes.body.token}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
