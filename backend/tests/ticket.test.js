const request = require('supertest');
const app = require('../app');

const registerAndLogin = async (userData) => {
  const res = await request(app).post('/api/auth/register').send(userData);
  return { token: res.body.token, user: res.body.user };
};

describe('Tickets API (/api/tickets)', () => {
  let userAuth;
  let agentAuth;
  let adminAuth;

  beforeEach(async () => {
    userAuth = await registerAndLogin({
      name: 'Normal User',
      email: 'user@test.com',
      password: 'Password123!',
      role: 'user'
    });

    agentAuth = await registerAndLogin({
      name: 'Support Agent',
      email: 'agent@test.com',
      password: 'Password123!',
      role: 'agent'
    });

    adminAuth = await registerAndLogin({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      role: 'admin'
    });
  });

  it('should create a new support ticket', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Wi-Fi drops repeatedly on laptop',
        issueDescription: 'Laptop disconnects from office wireless network every 5 minutes.',
        category: 'Network',
        priority: 'High'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.ticket.ticketId).toMatch(/^TKT-\d{6}$/);
    expect(res.body.ticket.status).toBe('Open');
    expect(res.body.ticket.priority).toBe('High');
  });

  it('should reject creating a ticket with missing fields', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({ issueTitle: 'Incomplete ticket' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should get all tickets scoped by user role', async () => {
    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Printer offline error',
        issueDescription: 'Unable to print anything to the 2nd floor HP printer.',
        category: 'Hardware',
        priority: 'Medium'
      });

    const userRes = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`);

    const adminRes = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${adminAuth.token}`);

    expect(userRes.statusCode).toBe(200);
    expect(userRes.body.tickets).toHaveLength(1);
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.tickets).toHaveLength(1);
  });

  it('should get a ticket by Mongo _id and friendly ticketId', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'VPN error 403',
        issueDescription: 'Corporate VPN client refuses connection from home internet.',
        category: 'Network',
        priority: 'High'
      });

    const byMongoId = await request(app)
      .get(`/api/tickets/${created.body.ticket._id}`)
      .set('Authorization', `Bearer ${userAuth.token}`);

    const byFriendlyId = await request(app)
      .get(`/api/tickets/${created.body.ticket.ticketId}`)
      .set('Authorization', `Bearer ${userAuth.token}`);

    expect(byMongoId.statusCode).toBe(200);
    expect(byMongoId.body.ticket.issueTitle).toBe('VPN error 403');
    expect(byFriendlyId.statusCode).toBe(200);
    expect(byFriendlyId.body.ticket._id).toBe(created.body.ticket._id);
  });

  it('should return 404 for an invalid or non-existent ticket ID', async () => {
    const res = await request(app)
      .get('/api/tickets/TKT-000000')
      .set('Authorization', `Bearer ${userAuth.token}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('should update a ticket successfully', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Slow laptop performance',
        issueDescription: 'System hangs when opening multiple Chrome tabs.',
        category: 'OS & Performance',
        priority: 'Low'
      });

    const res = await request(app)
      .put(`/api/tickets/${created.body.ticket._id}`)
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        priority: 'High',
        issueTitle: 'Extremely slow laptop performance'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.ticket.priority).toBe('High');
    expect(res.body.ticket.issueTitle).toBe('Extremely slow laptop performance');
  });

  it('should allow agent to update ticket status and forbid regular user', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Outlook not syncing',
        issueDescription: 'No new emails received since yesterday morning.',
        category: 'Email & Browser',
        priority: 'Medium'
      });

    const forbiddenRes = await request(app)
      .patch(`/api/tickets/${created.body.ticket._id}/status`)
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({ status: 'Resolved' });

    expect(forbiddenRes.statusCode).toBe(403);

    const agentRes = await request(app)
      .patch(`/api/tickets/${created.body.ticket._id}/status`)
      .set('Authorization', `Bearer ${agentAuth.token}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Rebuilt Outlook mail profile and verified sync.'
      });

    expect(agentRes.statusCode).toBe(200);
    expect(agentRes.body.ticket.status).toBe('Resolved');
    expect(agentRes.body.ticket.resolutionNotes).toContain('Rebuilt Outlook');
  });

  it('should allow admin to assign a ticket to an agent', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Software install blocked',
        issueDescription: 'Need admin elevation to install VS Code updates.',
        category: 'Software',
        priority: 'Medium'
      });

    const res = await request(app)
      .patch(`/api/tickets/${created.body.ticket._id}/assign`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ assignedAgent: agentAuth.user._id });

    expect(res.statusCode).toBe(200);
    expect(res.body.ticket.assignedAgent._id).toBe(agentAuth.user._id);
    expect(res.body.ticket.status).toBe('In Progress');
  });

  it('should delete a ticket', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userAuth.token}`)
      .send({
        issueTitle: 'Duplicate ticket to delete',
        issueDescription: 'Created by mistake, please remove this ticket.',
        category: 'Other',
        priority: 'Low'
      });

    const delRes = await request(app)
      .delete(`/api/tickets/${created.body.ticket._id}`)
      .set('Authorization', `Bearer ${userAuth.token}`);

    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.success).toBe(true);
  });
});
