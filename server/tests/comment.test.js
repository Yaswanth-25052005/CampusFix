import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import '../config/env.js';
import connectDB, { disconnectDB } from '../config/db.js';
import app from '../app.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import IssueComment from '../models/IssueComment.js';
import { provisionAdmin } from '../scripts/seedAdmin.js';

let server;
let baseUrl;
let studentAToken;
let studentBToken;
let adminToken;
let studentAId;
let studentBId;
let adminId;
let issueAId;

const runTag = Date.now();

const apiRequest = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  return { status: res.status, data: await res.json() };
};

describe('CampusFix Stage 10 - Issue Comments & Activity Timeline', () => {
  before(async () => {
    await connectDB();

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const regA = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Comment Student A',
        email: `comment_a_${runTag}@campusfix.test`,
        password: 'Password123!',
      },
    });
    assert.equal(regA.status, 201);
    studentAToken = regA.data.token;
    studentAId = regA.data.user.id;

    const regB = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Comment Student B',
        email: `comment_b_${runTag}@campusfix.test`,
        password: 'Password123!',
      },
    });
    assert.equal(regB.status, 201);
    studentBToken = regB.data.token;
    studentBId = regB.data.user.id;

    const adminCreds = {
      name: 'Comment Admin',
      email: `comment_admin_${runTag}@campusfix.test`,
      password: 'AdminPass123!',
    };
    const seeded = await provisionAdmin(adminCreds);
    adminId = seeded.user._id.toString();

    const adminLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: adminCreds.email, password: adminCreds.password },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.token;

    const createRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: studentAToken,
      body: {
        title: `Comment Timeline Test Issue ${runTag}`,
        description: 'Testing chronological comment timeline between student and admin.',
        category: 'Infrastructure',
        priority: 'Medium',
      },
    });
    assert.equal(createRes.status, 201);
    issueAId = createRes.data.issue._id;
  });

  after(async () => {
    if (issueAId) {
      await IssueComment.deleteMany({ issue: issueAId });
      await Issue.deleteMany({ _id: issueAId });
    }
    const userIds = [studentAId, studentBId, adminId].filter(Boolean);
    if (userIds.length > 0) {
      await User.deleteMany({ _id: { $in: userIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('rejects unauthenticated requests on student and admin comment endpoints', async () => {
    const responses = await Promise.all([
      apiRequest(`/api/issues/${issueAId}/comments`),
      apiRequest(`/api/issues/${issueAId}/comments`, {
        method: 'POST',
        body: { message: 'Unauthorized comment' },
      }),
      apiRequest(`/api/admin/issues/${issueAId}/comments`),
      apiRequest(`/api/admin/issues/${issueAId}/comments`, {
        method: 'POST',
        body: { message: 'Unauthorized admin comment' },
      }),
    ]);

    for (const res of responses) {
      assert.equal(res.status, 401);
    }
  });

  it('rejects student access to admin comment endpoints with 403', async () => {
    const getRes = await apiRequest(`/api/admin/issues/${issueAId}/comments`, {
      token: studentAToken,
    });
    const postRes = await apiRequest(`/api/admin/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: 'Student trying admin comment route' },
    });

    assert.equal(getRes.status, 403);
    assert.equal(postRes.status, 403);
  });

  it('enforces student ownership isolation and handles invalid/nonexistent issues', async () => {
    const fakeId = '507f1f77bcf86cd799439011';

    // Student B cannot view or comment on Student A's issue -> 404
    const getOther = await apiRequest(`/api/issues/${issueAId}/comments`, {
      token: studentBToken,
    });
    const postOther = await apiRequest(`/api/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentBToken,
      body: { message: 'Trying to comment on another student issue' },
    });
    assert.equal(getOther.status, 404);
    assert.equal(postOther.status, 404);

    // Nonexistent issue -> 404 for both student and admin
    const studentMissing = await apiRequest(`/api/issues/${fakeId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: 'Missing issue comment' },
    });
    const adminMissing = await apiRequest(`/api/admin/issues/${fakeId}/comments`, {
      method: 'POST',
      token: adminToken,
      body: { message: 'Missing issue admin comment' },
    });
    assert.equal(studentMissing.status, 404);
    assert.equal(adminMissing.status, 404);

    // Invalid ObjectId -> 400
    const badId = await apiRequest('/api/issues/invalid-id/comments', {
      token: studentAToken,
    });
    const adminBadId = await apiRequest('/api/admin/issues/invalid-id/comments', {
      token: adminToken,
    });
    assert.equal(badId.status, 400);
    assert.equal(adminBadId.status, 400);
  });

  it('validates comment messages and blocks status modification via comments', async () => {
    const emptyMsg = await apiRequest(`/api/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: '    ' },
    });
    assert.equal(emptyMsg.status, 400);

    const tooLong = await apiRequest(`/api/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: 'x'.repeat(1001) },
    });
    assert.equal(tooLong.status, 400);

    const statusInjection = await apiRequest(`/api/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: 'Attempt status piggyback', status: 'Resolved' },
    });
    assert.equal(statusInjection.status, 400);
  });

  it('supports chronological student and admin comments with safe author fields', async () => {
    const studentPost = await apiRequest(`/api/issues/${issueAId}/comments`, {
      method: 'POST',
      token: studentAToken,
      body: { message: '  The corridor light is also flickering near room 105.  ' },
    });
    assert.equal(studentPost.status, 201);
    assert.equal(
      studentPost.data.comment.message,
      'The corridor light is also flickering near room 105.'
    );
    assert.equal(studentPost.data.comment.author.name, 'Comment Student A');
    assert.equal(studentPost.data.comment.author.role, 'student');
    assert.equal('email' in studentPost.data.comment.author, false);
    assert.equal('password' in studentPost.data.comment.author, false);

    const adminPost = await apiRequest(`/api/admin/issues/${issueAId}/comments`, {
      method: 'POST',
      token: adminToken,
      body: { message: 'Maintenance team scheduled for inspection today.' },
    });
    assert.equal(adminPost.status, 201);
    assert.equal(adminPost.data.comment.author.name, 'Comment Admin');
    assert.equal(adminPost.data.comment.author.role, 'admin');
    assert.equal('email' in adminPost.data.comment.author, false);
    assert.equal('password' in adminPost.data.comment.author, false);

    // Both student and admin retrieve chronological timeline
    const studentList = await apiRequest(`/api/issues/${issueAId}/comments`, {
      token: studentAToken,
    });
    const adminList = await apiRequest(`/api/admin/issues/${issueAId}/comments`, {
      token: adminToken,
    });

    assert.equal(studentList.status, 200);
    assert.equal(adminList.status, 200);
    assert.equal(studentList.data.count, 2);
    assert.equal(adminList.data.count, 2);
    assert.equal(studentList.data.comments[0].author.role, 'student');
    assert.equal(studentList.data.comments[1].author.role, 'admin');

    // Verify issue status remained unchanged
    const issueCheck = await apiRequest(`/api/issues/${issueAId}`, {
      token: studentAToken,
    });
    assert.equal(issueCheck.status, 200);
    assert.equal(issueCheck.data.issue.status, 'Open');
  });
});
