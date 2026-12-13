import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import '../config/env.js';
import connectDB, { disconnectDB } from '../config/db.js';
import app from '../app.js';
import User from '../models/User.js';

let server;
let baseUrl;
let testUserId;
const createdUserIds = [];

const runTag = Date.now();
const testUser = {
  name: 'Auth Suite Student',
  email: `auth_suite_${runTag}@campusfix.test`,
  password: 'Password123!',
};

const apiRequest = async (path, { method = 'GET', token, body, rawBody } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(rawBody !== undefined
      ? { body: rawBody }
      : body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
  });

  return { status: res.status, headers: res.headers, data: await res.json() };
};

describe('CampusFix Stage 11 - Authentication & Security Hardening', () => {
  before(async () => {
    await connectDB();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('sets security headers and handles malformed JSON payloads with 400', async () => {
    const health = await apiRequest('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');
    assert.equal(health.headers.get('referrer-policy'), 'no-referrer');

    const badJson = await apiRequest('/api/auth/login', {
      method: 'POST',
      rawBody: '{"email": "broken',
    });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.data.success, false);
    assert.equal(badJson.data.message, 'Invalid JSON payload.');
  });

  it('rejects non-object auth bodies and enforces registration string boundaries', async () => {
    const registerArray = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: [],
    });
    const loginArray = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: [],
    });
    assert.equal(registerArray.status, 400);
    assert.equal(loginArray.status, 400);

    const shortName = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'A',
        email: `short_name_${runTag}@campusfix.test`,
        password: 'Password123!',
      },
    });
    const longName = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'N'.repeat(81),
        email: `long_name_${runTag}@campusfix.test`,
        password: 'Password123!',
      },
    });
    const shortPassword = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Short Password',
        email: `short_password_${runTag}@campusfix.test`,
        password: '12345',
      },
    });
    assert.equal(shortName.status, 400);
    assert.equal(longName.status, 400);
    assert.equal(shortPassword.status, 400);

    const boundaryUser = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'N'.repeat(80),
        email: `boundary_user_${runTag}@campusfix.test`,
        password: 'P'.repeat(128),
      },
    });
    assert.equal(boundaryUser.status, 201);
    createdUserIds.push(boundaryUser.data.user.id);
  });

  it('registers a student (ignoring admin role), hashes password, and blocks duplicates', async () => {
    const reg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        ...testUser,
        email: testUser.email.toUpperCase(),
        role: 'admin',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.success, true);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.role, 'student');
    assert.equal(reg.data.user.email, testUser.email);
    assert.equal('password' in reg.data.user, false);
    testUserId = reg.data.user.id;
    createdUserIds.push(testUserId);

    const dbUser = await User.findById(reg.data.user.id).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, testUser.password);
    assert.ok(dbUser.password.startsWith('$2'));

    const duplicate = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: testUser,
    });
    assert.equal(duplicate.status, 409);

    const oversizedPass = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Long Pass User',
        email: `longpass_${runTag}@campusfix.test`,
        password: 'a'.repeat(129),
      },
    });
    assert.equal(oversizedPass.status, 400);
  });

  it('authenticates valid login and rejects wrong credentials generically', async () => {
    const loginOk = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: testUser.email.toUpperCase(), password: testUser.password },
    });
    assert.equal(loginOk.status, 200);
    assert.ok(loginOk.data.token);
    assert.equal('password' in loginOk.data.user, false);

    const wrongPass = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: testUser.email, password: 'WrongPassword!' },
    });
    const unknownEmail = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: `missing_${runTag}@campusfix.test`, password: testUser.password },
    });
    assert.equal(wrongPass.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPass.data.message, unknownEmail.data.message);
  });

  it('validates JWTs on GET /api/auth/me including expired, invalid-id, and deleted-user tokens', async () => {
    const secret = process.env.JWT_SECRET.trim();
    const userId = testUserId;

    const validToken = jwt.sign({ id: userId, role: 'student' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const meOk = await apiRequest('/api/auth/me', { token: validToken });
    assert.equal(meOk.status, 200);
    assert.equal(meOk.data.user.email, testUser.email);

    const noToken = await apiRequest('/api/auth/me');
    assert.equal(noToken.status, 401);

    const tampered = await apiRequest('/api/auth/me', { token: `${validToken}x` });
    assert.equal(tampered.status, 401);

    const expiredToken = jwt.sign({ id: userId, role: 'student' }, secret, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const expiredRes = await apiRequest('/api/auth/me', { token: expiredToken });
    assert.equal(expiredRes.status, 401);

    const nonObjectIdToken = jwt.sign({ id: 'not-an-objectid', role: 'student' }, secret, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const badClaimRes = await apiRequest('/api/auth/me', { token: nonObjectIdToken });
    assert.equal(badClaimRes.status, 401);

    const deletedUserToken = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'student' },
      secret,
      { algorithm: 'HS256', expiresIn: '1h' }
    );
    const deletedRes = await apiRequest('/api/auth/me', { token: deletedUserToken });
    assert.equal(deletedRes.status, 401);
  });
});
