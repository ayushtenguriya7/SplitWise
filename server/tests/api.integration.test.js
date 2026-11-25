import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/modules/auth/user.model.js';
import { Membership } from '../src/modules/groups/membership.model.js';
import { Settlement } from '../src/modules/settlements/settlement.model.js';
import { Activity } from '../src/modules/activity/activity.model.js';

// Chainable Mongoose query stub for fast, isolated HTTP integration tests
function mockQuery(result) {
  const q = {
    populate() {
      return q;
    },
    sort() {
      return q;
    },
    limit() {
      return q;
    },
    lean() {
      return q;
    },
    select() {
      return q;
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return q;
}

function makeAuthCookie(userId) {
  const token = jwt.sign({ userId }, env.jwtSecret, { expiresIn: '1h' });
  return `token=${token}`;
}

describe('API integration & security tests', () => {
  const app = createApp();
  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  const groupId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /health returns 200 ok with Helmet security headers', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('GET /api/v1/auth/me rejects unauthenticated callers with 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_TOKEN');
  });

  it('POST /api/v1/auth/register validates input with Zod before hitting DB', async () => {
    const createSpy = vi.spyOn(User, 'create');

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('POST /api/v1/auth/register sets an httpOnly cookie and /me restores the user', async () => {
    vi.spyOn(User, 'create').mockResolvedValue({
      _id: userAId,
      name: 'Ayush',
      email: 'ayush@example.com',
      passwordHash: await bcrypt.hash('password123', 4),
    });

    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Ayush', email: 'ayush@example.com', password: 'password123' });

    expect(regRes.status).toBe(201);
    expect(regRes.body.user).toEqual({
      id: userAId,
      name: 'Ayush',
      email: 'ayush@example.com',
    });

    const cookies = regRes.headers['set-cookie'];
    expect(cookies[0]).toContain('HttpOnly');

    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userAId,
      name: 'Ayush',
      email: 'ayush@example.com',
    });

    const meRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookies);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('ayush@example.com');
  });

  it('BOLA check: non-member (or pending invitee) receives 404 on group routes', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userBId,
      name: 'Bob',
      email: 'bob@example.com',
    });
    vi.spyOn(Membership, 'findOne').mockResolvedValue(null);

    const res = await request(app)
      .get(`/api/v1/groups/${groupId}`)
      .set('Cookie', [makeAuthCookie(userBId)]);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('GROUP_NOT_FOUND');
  });

  it('RBAC check: non-admin member receives 403 when trying to invite members', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userBId,
      name: 'Bob',
      email: 'bob@example.com',
    });
    vi.spyOn(Membership, 'findOne').mockResolvedValue({
      group: groupId,
      user: userBId,
      role: 'member',
      status: 'accepted',
    });

    const res = await request(app)
      .post(`/api/v1/groups/${groupId}/members`)
      .set('Cookie', [makeAuthCookie(userBId)])
      .send({ email: 'charlie@example.com' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_ADMIN');
  });

  it('Settlement authorization: non-recipient receives 403 NOT_RECIPIENT', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userAId,
      name: 'Ayush',
      email: 'ayush@example.com',
    });
    vi.spyOn(Membership, 'findOne').mockResolvedValue({
      group: groupId,
      user: userAId,
      role: 'admin',
      status: 'accepted',
    });

    // User A tries to mark a payment where User B is the recipient
    const res = await request(app)
      .post(`/api/v1/groups/${groupId}/settlements`)
      .set('Cookie', [makeAuthCookie(userAId)])
      .send({ from: userAId, to: userBId, amountPaise: 50000 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_RECIPIENT');
  });

  it('Settlement idempotency: creates once (201), replays safely (200), rejects payload mismatch (409)', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userBId,
      name: 'Bob',
      email: 'bob@example.com',
    });
    vi.spyOn(Membership, 'findOne').mockResolvedValue({
      group: groupId,
      user: userBId,
      role: 'member',
      status: 'accepted',
    });
    vi.spyOn(Membership, 'countDocuments').mockResolvedValue(2);

    const savedSettlement = {
      _id: new mongoose.Types.ObjectId().toString(),
      group: groupId,
      from: { _id: userAId, name: 'Ayush', email: 'ayush@example.com' },
      to: { _id: userBId, name: 'Bob', email: 'bob@example.com' },
      amountPaise: 50000,
      idempotencyKey: 'idem-key-123',
    };

    const findOneSpy = vi.spyOn(Settlement, 'findOne').mockImplementation(() => mockQuery(null));
    const createSpy = vi.spyOn(Settlement, 'create').mockResolvedValue({ _id: savedSettlement._id });
    vi.spyOn(Settlement, 'findById').mockImplementation(() => mockQuery(savedSettlement));
    vi.spyOn(Activity, 'create').mockResolvedValue({});

    // 1. First request creates settlement (201)
    const first = await request(app)
      .post(`/api/v1/groups/${groupId}/settlements`)
      .set('Cookie', [makeAuthCookie(userBId)])
      .set('Idempotency-Key', 'idem-key-123')
      .send({ from: userAId, to: userBId, amountPaise: 50000 });

    expect(first.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);

    // 2. Retry with same key & payload returns 200 without calling Settlement.create again
    createSpy.mockClear();
    findOneSpy.mockImplementation(() => mockQuery(savedSettlement));

    const replay = await request(app)
      .post(`/api/v1/groups/${groupId}/settlements`)
      .set('Cookie', [makeAuthCookie(userBId)])
      .set('Idempotency-Key', 'idem-key-123')
      .send({ from: userAId, to: userBId, amountPaise: 50000 });

    expect(replay.status).toBe(200);
    expect(createSpy).not.toHaveBeenCalled();

    // 3. Reusing the same key with a different amount returns 409 Conflict
    const mismatch = await request(app)
      .post(`/api/v1/groups/${groupId}/settlements`)
      .set('Cookie', [makeAuthCookie(userBId)])
      .set('Idempotency-Key', 'idem-key-123')
      .send({ from: userAId, to: userBId, amountPaise: 99900 });

    expect(mismatch.status).toBe(409);
    expect(mismatch.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('Invite acceptance: pending invitee can accept invite and join group', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: userBId,
      name: 'Bob',
      email: 'bob@example.com',
    });
    vi.spyOn(Membership, 'findOneAndUpdate').mockImplementation(() =>
      mockQuery({
        group: { _id: groupId, name: 'Goa Trip' },
        role: 'member',
        status: 'accepted',
      })
    );
    vi.spyOn(Activity, 'create').mockResolvedValue({});

    const res = await request(app)
      .post(`/api/v1/groups/invites/${groupId}/accept`)
      .set('Cookie', [makeAuthCookie(userBId)]);

    expect(res.status).toBe(200);
    expect(res.body.group).toEqual({
      id: groupId,
      name: 'Goa Trip',
      role: 'member',
    });
  });
});
