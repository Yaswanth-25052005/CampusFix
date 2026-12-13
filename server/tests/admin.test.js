import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import '../config/env.js';
import connectDB, { disconnectDB } from '../config/db.js';
import app from '../app.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import { provisionAdmin } from '../scripts/seedAdmin.js';

let server;
let baseUrl;
let adminToken;
let studentAToken;
let adminId;
let studentAId;
let studentBId;
const createdIssueIds = [];

const runTag = Date.now();
const adminCreds = {
  name: 'Stage 7 Test Admin',
  email: `stage7_admin_${runTag}@campusfix.test`,
  password: 'AdminPass123!',
};
const studentACreds = {
  name: 'Stage 7 Student A',
  email: `stage7_student_a_${runTag}@campusfix.test`,
  password: 'StudentPass123!',
};
const studentBCreds = {
  name: 'Stage 7 Student B',
  email: `stage7_student_b_${runTag}@campusfix.test`,
  password: 'StudentPass123!',
};

const apiRequest = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  const data = await res.json();
  return { status: res.status, data };
};

describe('CampusFix Stage 7 - Admin Authorization & Issue Management', () => {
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
      body: studentACreds,
    });
    assert.equal(regA.status, 201);
    studentAToken = regA.data.token;
    studentAId = regA.data.user.id;

    const regB = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: studentBCreds,
    });
    assert.equal(regB.status, 201);
    const studentBToken = regB.data.token;
    studentBId = regB.data.user.id;

    // Provision admin safely via script helper
    const seeded = await provisionAdmin(adminCreds);
    assert.equal(seeded.created, true);
    adminId = seeded.user._id.toString();

    const adminLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: adminCreds.email, password: adminCreds.password },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    // Create 3 issues across two students for filtering and pagination tests
    const issuePayloads = [
      {
        token: studentAToken,
        body: {
          title: `Stage7 Electricity Failure ${runTag}`,
          description: 'Power outage in lecture room 101 since morning.',
          category: 'Electricity',
          priority: 'High',
        },
      },
      {
        token: studentAToken,
        body: {
          title: `Stage7 Cleanliness Report ${runTag}`,
          description: 'Cafeteria seating area needs deep cleaning.',
          category: 'Cleanliness',
          priority: 'Low',
        },
      },
      {
        token: studentBToken,
        body: {
          title: `Stage7 Water Leak ${runTag}`,
          description: 'Sink pipe leaking continuously in science block.',
          category: 'Water Supply',
          priority: 'High',
        },
      },
    ];

    for (const item of issuePayloads) {
      const res = await apiRequest('/api/issues', {
        method: 'POST',
        token: item.token,
        body: item.body,
      });
      assert.equal(res.status, 201);
      createdIssueIds.push(res.data.issue._id);
    }
  });

  after(async () => {
    if (createdIssueIds.length > 0) {
      await Issue.deleteMany({ _id: { $in: createdIssueIds } });
    }
    const userIds = [adminId, studentAId, studentBId].filter(Boolean);
    if (userIds.length > 0) {
      await User.deleteMany({ _id: { $in: userIds } });
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('provisionAdmin avoids overwriting existing admin or non-admin accounts', async () => {
    const secondRun = await provisionAdmin({
      ...adminCreds,
      name: 'Attempted Overwrite',
      password: 'DifferentPassword123!',
    });
    assert.equal(secondRun.created, false);
    assert.equal(secondRun.user.name, adminCreds.name);

    await assert.rejects(
      () =>
        provisionAdmin({
          name: 'Student Hijack',
          email: studentACreds.email,
          password: 'NewPassword123!',
        }),
      /already exists with role 'student'/i
    );
  });

  it('rejects unauthenticated requests to admin endpoints with 401', async () => {
    const issueId = createdIssueIds[0];

    const listRes = await apiRequest('/api/admin/issues');
    const detailRes = await apiRequest(`/api/admin/issues/${issueId}`);
    const statusRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      body: { status: 'In Progress' },
    });

    assert.equal(listRes.status, 401);
    assert.equal(detailRes.status, 401);
    assert.equal(statusRes.status, 401);
  });

  it('rejects authenticated student access to admin endpoints with 403', async () => {
    const issueId = createdIssueIds[0];

    const listRes = await apiRequest('/api/admin/issues', { token: studentAToken });
    const detailRes = await apiRequest(`/api/admin/issues/${issueId}`, {
      token: studentAToken,
    });
    const statusRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: studentAToken,
      body: { status: 'Resolved' },
    });

    assert.equal(listRes.status, 403);
    assert.equal(detailRes.status, 403);
    assert.equal(statusRes.status, 403);
  });

  it('allows admin to retrieve all issues and inspect individual issue details', async () => {
    const listRes = await apiRequest('/api/admin/issues?limit=50', {
      token: adminToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.success, true);

    const returnedIds = new Set(listRes.data.issues.map((i) => i._id));
    for (const id of createdIssueIds) {
      assert.equal(returnedIds.has(id), true);
    }

    const detailRes = await apiRequest(`/api/admin/issues/${createdIssueIds[2]}`, {
      token: adminToken,
    });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.issue._id, createdIssueIds[2]);
    assert.equal(detailRes.data.issue.reportedBy._id, studentBId);
  });

  it('supports filtering by status, category, priority and pagination', async () => {
    const filteredRes = await apiRequest(
      '/api/admin/issues?status=Open&category=Electricity&priority=High',
      { token: adminToken }
    );
    assert.equal(filteredRes.status, 200);
    assert.equal(
      filteredRes.data.issues.some((i) => i._id === createdIssueIds[0]),
      true
    );
    for (const issue of filteredRes.data.issues) {
      assert.equal(issue.status, 'Open');
      assert.equal(issue.category, 'Electricity');
      assert.equal(issue.priority, 'High');
    }

    // Pagination across page 1 and page 2 with limit=2
    const page1 = await apiRequest('/api/admin/issues?page=1&limit=2', {
      token: adminToken,
    });
    const page2 = await apiRequest('/api/admin/issues?page=2&limit=2', {
      token: adminToken,
    });
    assert.equal(page1.status, 200);
    assert.equal(page2.status, 200);
    assert.equal(page1.data.page, 1);
    assert.equal(page1.data.limit, 2);
    assert.equal(page1.data.issues.length, 2);
    assert.ok(page2.data.issues.length >= 1);

    const p1Ids = new Set(page1.data.issues.map((i) => i._id));
    for (const item of page2.data.issues) {
      assert.equal(p1Ids.has(item._id), false, 'Page 2 should not repeat Page 1 items');
    }

    // Reject invalid filter or pagination params
    const badFilter = await apiRequest('/api/admin/issues?status=Unknown', {
      token: adminToken,
    });
    const badPage = await apiRequest('/api/admin/issues?page=0', {
      token: adminToken,
    });
    const pollutedPage = await apiRequest('/api/admin/issues?page=1&page=2', {
      token: adminToken,
    });
    assert.equal(badFilter.status, 400);
    assert.equal(badPage.status, 400);
    assert.equal(pollutedPage.status, 400);
  });

  it('allows admin to update status and save resolution notes while rejecting invalid inputs', async () => {
    const issueId = createdIssueIds[0];

    // Reject invalid ObjectId and nonexistent ObjectId
    const invalidIdRes = await apiRequest('/api/admin/issues/not-a-valid-id/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'In Progress' },
    });
    assert.equal(invalidIdRes.status, 400);

    const missingIdRes = await apiRequest(
      '/api/admin/issues/507f1f77bcf86cd799439011/status',
      {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'In Progress' },
      }
    );
    assert.equal(missingIdRes.status, 404);

    // Reject invalid status
    const badStatusRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Archived' },
    });
    assert.equal(badStatusRes.status, 400);

    // Reject modifying reportedBy or arbitrary fields
    const protectedFieldRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'In Progress', reportedBy: adminId },
    });
    assert.equal(protectedFieldRes.status, 403);

    const extraFieldRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'In Progress', title: 'Changed by status endpoint' },
    });
    assert.equal(extraFieldRes.status, 400);

    // Update status to In Progress, then Resolved with resolutionNotes
    const inProgressRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'In Progress' },
    });
    assert.equal(inProgressRes.status, 200);
    assert.equal(inProgressRes.data.issue.status, 'In Progress');

    const resolveRes = await apiRequest(`/api/admin/issues/${issueId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        status: 'Resolved',
        resolutionNotes: '  Replaced main breaker in room 101.  ',
      },
    });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.data.issue.status, 'Resolved');
    assert.equal(
      resolveRes.data.issue.resolutionNotes,
      'Replaced main breaker in room 101.'
    );
  });
});
