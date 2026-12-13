import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import '../config/env.js';
import connectDB, { disconnectDB } from '../config/db.js';
import app from '../app.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';

let server;
let baseUrl;
let tokenA;
let tokenB;
let userAId;
let userBId;

const runTag = Date.now();
const studentA = {
  name: 'Issue Test Student A',
  email: `issue_test_a_${runTag}@campusfix.test`,
  password: 'Password123!',
};
const studentB = {
  name: 'Issue Test Student B',
  email: `issue_test_b_${runTag}@campusfix.test`,
  password: 'Password123!',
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

describe('CampusFix Stage 6 - Issue Management API', () => {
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
      body: studentA,
    });
    assert.equal(regA.status, 201);
    tokenA = regA.data.token;
    userAId = regA.data.user.id;

    const regB = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: studentB,
    });
    assert.equal(regB.status, 201);
    tokenB = regB.data.token;
    userBId = regB.data.user.id;
  });

  after(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Issue.deleteMany({ reportedBy: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('GET /api/health returns service status', async () => {
    const { status, data } = await apiRequest('/api/health');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.status, 'ok');
  });

  it('rejects unauthenticated requests across all issue endpoints', async () => {
    const fakeId = '507f1f77bcf86cd799439011';

    const responses = await Promise.all([
      apiRequest('/api/issues', {
        method: 'POST',
        body: {
          title: 'Broken projector',
          description: 'Projector in room 204 will not power on.',
          category: 'Classroom',
        },
      }),
      apiRequest('/api/issues'),
      apiRequest(`/api/issues/${fakeId}`),
      apiRequest(`/api/issues/${fakeId}`, {
        method: 'PATCH',
        body: { title: 'Updated title here' },
      }),
      apiRequest(`/api/issues/${fakeId}`, { method: 'DELETE' }),
    ]);

    for (const res of responses) {
      assert.equal(res.status, 401);
      assert.equal(res.data.success, false);
    }
  });

  it('rejects invalid or missing fields on POST /api/issues', async () => {
    const emptyRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {},
    });
    assert.equal(emptyRes.status, 400);

    const shortTitleRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'WiFi',
        description: 'Campus wifi is completely down in building B.',
        category: 'Wi-Fi / Internet',
      },
    });
    assert.equal(shortTitleRes.status, 400);

    const badCategoryRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'Broken AC unit',
        description: 'The air conditioning in hall 3 is leaking water.',
        category: 'InvalidCategory',
      },
    });
    assert.equal(badCategoryRes.status, 400);

    const badPriorityRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'Broken AC unit',
        description: 'The air conditioning in hall 3 is leaking water.',
        category: 'Infrastructure',
        priority: 'Urgent',
      },
    });
    assert.equal(badPriorityRes.status, 400);
  });

  it('validates issue body shapes, string types, and length boundaries on create and update', async () => {
    const nonObjectBody = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: [],
    });
    assert.equal(nonObjectBody.status, 400);

    const invalidCreateFields = [
      { title: 123 },
      { description: { text: 'not a string' } },
      { category: ['Classroom'] },
      { priority: 1 },
      { title: 'T'.repeat(101) },
      { description: 'D'.repeat(2001) },
    ];
    for (const fields of invalidCreateFields) {
      const response = await apiRequest('/api/issues', {
        method: 'POST',
        token: tokenA,
        body: {
          title: 'Valid issue title',
          description: 'A valid issue description.',
          category: 'Classroom',
          ...fields,
        },
      });
      assert.equal(response.status, 400);
    }

    const createBoundary = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {
        title: 'Title',
        description: '1234567890',
        category: 'Classroom',
      },
    });
    assert.equal(createBoundary.status, 201);
    const boundaryIssueId = createBoundary.data.issue._id;

    try {
      const nonObjectUpdate = await apiRequest(`/api/issues/${boundaryIssueId}`, {
        method: 'PATCH',
        token: tokenA,
        body: [],
      });
      const emptyUpdate = await apiRequest(`/api/issues/${boundaryIssueId}`, {
        method: 'PATCH',
        token: tokenA,
        body: {},
      });
      const unsupportedOnlyUpdate = await apiRequest(`/api/issues/${boundaryIssueId}`, {
        method: 'PATCH',
        token: tokenA,
        body: { resolutionNotes: 'Not an editable student field.' },
      });
      assert.equal(nonObjectUpdate.status, 400);
      assert.equal(emptyUpdate.status, 400);
      assert.equal(unsupportedOnlyUpdate.status, 400);

      const invalidUpdateFields = [
        { title: 123 },
        { description: { text: 'not a string' } },
        { category: ['Classroom'] },
        { priority: 1 },
        { title: 'T'.repeat(101) },
        { description: 'D'.repeat(2001) },
      ];
      for (const fields of invalidUpdateFields) {
        const response = await apiRequest(`/api/issues/${boundaryIssueId}`, {
          method: 'PATCH',
          token: tokenA,
          body: fields,
        });
        assert.equal(response.status, 400);
      }

      const updateBoundary = await apiRequest(`/api/issues/${boundaryIssueId}`, {
        method: 'PATCH',
        token: tokenA,
        body: { title: 'Title', description: '1234567890' },
      });
      assert.equal(updateBoundary.status, 200);
      assert.equal(updateBoundary.data.issue.title, 'Title');
      assert.equal(updateBoundary.data.issue.description, '1234567890');
    } finally {
      await Issue.deleteOne({ _id: boundaryIssueId });
    }
  });

  it('rejects invalid MongoDB ObjectIds with 400', async () => {
    const getRes = await apiRequest('/api/issues/invalid-object-id', {
      token: tokenA,
    });
    assert.equal(getRes.status, 400);

    const patchRes = await apiRequest('/api/issues/invalid-object-id', {
      method: 'PATCH',
      token: tokenA,
      body: { title: 'Valid updated title' },
    });
    assert.equal(patchRes.status, 400);

    const delRes = await apiRequest('/api/issues/invalid-object-id', {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(delRes.status, 400);
  });

  it('creates an issue attributed to req.user and enforces ownership and status rules', async () => {
    // 1. Create issue while attempting to spoof reportedBy and status
    const createRes = await apiRequest('/api/issues', {
      method: 'POST',
      token: tokenA,
      body: {
        title: '  Lab 4 Wi-Fi outage  ',
        description: '  No internet connectivity on the second floor lab workstations.  ',
        category: 'Wi-Fi / Internet',
        reportedBy: userBId,
        status: 'Resolved',
      },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.success, true);

    const created = createRes.data.issue;
    assert.equal(created.title, 'Lab 4 Wi-Fi outage');
    assert.equal(created.priority, 'Medium');
    assert.equal(created.status, 'Open');
    assert.equal(created.reportedBy._id, userAId);

    const issueId = created._id;

    // 2. Fetch own issues (A sees 1, B sees 0)
    const listA = await apiRequest('/api/issues', { token: tokenA });
    assert.equal(listA.status, 200);
    assert.equal(listA.data.count, 1);
    assert.equal(listA.data.issues[0]._id, issueId);

    const listB = await apiRequest('/api/issues', { token: tokenB });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.count, 0);

    // 3. Fetch own issue by ID
    const getOwn = await apiRequest(`/api/issues/${issueId}`, { token: tokenA });
    assert.equal(getOwn.status, 200);
    assert.equal(getOwn.data.issue._id, issueId);

    // 4. Another user cannot view, update, or delete A's issue (returns 404)
    const getOther = await apiRequest(`/api/issues/${issueId}`, { token: tokenB });
    assert.equal(getOther.status, 404);

    const patchOther = await apiRequest(`/api/issues/${issueId}`, {
      method: 'PATCH',
      token: tokenB,
      body: { title: 'Tampered by student B' },
    });
    assert.equal(patchOther.status, 404);

    const delOther = await apiRequest(`/api/issues/${issueId}`, {
      method: 'DELETE',
      token: tokenB,
    });
    assert.equal(delOther.status, 404);

    // 5. Update own Open issue
    const updateOk = await apiRequest(`/api/issues/${issueId}`, {
      method: 'PATCH',
      token: tokenA,
      body: {
        title: 'Lab 4 Wi-Fi completely down',
        priority: 'High',
        category: 'Laboratory',
      },
    });
    assert.equal(updateOk.status, 200);
    assert.equal(updateOk.data.issue.title, 'Lab 4 Wi-Fi completely down');
    assert.equal(updateOk.data.issue.priority, 'High');
    assert.equal(updateOk.data.issue.category, 'Laboratory');
    assert.equal(updateOk.data.issue.status, 'Open');

    // 6. Attempt to update status or reportedBy as student -> rejected (403)
    const statusUpdate = await apiRequest(`/api/issues/${issueId}`, {
      method: 'PATCH',
      token: tokenA,
      body: { status: 'Resolved' },
    });
    assert.equal(statusUpdate.status, 403);

    const reporterUpdate = await apiRequest(`/api/issues/${issueId}`, {
      method: 'PATCH',
      token: tokenA,
      body: { reportedBy: userBId },
    });
    assert.equal(reporterUpdate.status, 403);

    // 7. Transition issue to In Progress in DB; update and delete must be rejected
    await Issue.findByIdAndUpdate(issueId, { status: 'In Progress' });

    const editNonOpen = await apiRequest(`/api/issues/${issueId}`, {
      method: 'PATCH',
      token: tokenA,
      body: { title: 'Should fail when In Progress' },
    });
    assert.equal(editNonOpen.status, 400);

    const deleteNonOpen = await apiRequest(`/api/issues/${issueId}`, {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(deleteNonOpen.status, 400);

    // 8. Transition back to Open -> delete succeeds and subsequent GET returns 404
    await Issue.findByIdAndUpdate(issueId, { status: 'Open' });

    const deleteOpen = await apiRequest(`/api/issues/${issueId}`, {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(deleteOpen.status, 200);
    assert.equal(deleteOpen.data.success, true);

    const getAfterDelete = await apiRequest(`/api/issues/${issueId}`, {
      token: tokenA,
    });
    assert.equal(getAfterDelete.status, 404);
  });
});
