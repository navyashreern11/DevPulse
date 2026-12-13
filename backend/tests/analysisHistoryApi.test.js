const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../app');
const AnalysisHistory = require('../models/AnalysisHistory');

const server = app.listen(0);

const getServerPort = async () => {
  if (!server.listening) {
    await once(server, 'listening');
  }

  return server.address().port;
};

const createQuery = (result) => {
  const calls = {};
  const query = {
    sort(value) {
      calls.sort = value;
      return this;
    },
    skip(value) {
      calls.skip = value;
      return this;
    },
    limit(value) {
      calls.limit = value;
      return this;
    },
    lean() {
      return this;
    },
    exec: async () => result,
  };

  return { calls, query };
};

test('lists history using newest-first sorting and paginated results', async (t) => {
  const items = [{ _id: 'history-id', changedFiles: ['src/app.ts'] }];
  const query = createQuery(items);
  t.mock.method(AnalysisHistory, 'find', () => query.query);
  t.mock.method(AnalysisHistory, 'countDocuments', async () => 11);

  const port = await getServerPort();
  const response = await fetch(
    `http://127.0.0.1:${port}/api/analyses?page=2&limit=5`,
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(result.items, items);
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 5,
    total: 11,
    totalPages: 3,
  });
  assert.deepEqual(query.calls, {
    sort: { createdAt: -1 },
    skip: 5,
    limit: 5,
  });
});

test('defaults pagination values and limits page size to 100', async (t) => {
  const query = createQuery([]);
  t.mock.method(AnalysisHistory, 'find', () => query.query);
  t.mock.method(AnalysisHistory, 'countDocuments', async () => 0);

  const port = await getServerPort();
  const response = await fetch(
    `http://127.0.0.1:${port}/api/analyses?limit=500`,
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(result.pagination, {
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
  });
  assert.equal(query.calls.skip, 0);
  assert.equal(query.calls.limit, 100);
});

test('rejects invalid pagination values', async () => {
  const port = await getServerPort();
  const response = await fetch(
    `http://127.0.0.1:${port}/api/analyses?page=0&limit=10`,
  );

  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /page must be a positive integer/);
});

test('retrieves a history record, returns 404 when missing, and rejects invalid IDs', async (t) => {
  let record = { _id: '507f1f77bcf86cd799439011', changedFiles: ['src/app.ts'] };
  t.mock.method(AnalysisHistory, 'findById', () => createQuery(record).query);

  const port = await getServerPort();
  const foundResponse = await fetch(
    `http://127.0.0.1:${port}/api/analyses/507f1f77bcf86cd799439011`,
  );
  assert.equal(foundResponse.status, 200);
  assert.deepEqual(await foundResponse.json(), record);

  record = null;
  const missingResponse = await fetch(
    `http://127.0.0.1:${port}/api/analyses/507f1f77bcf86cd799439011`,
  );
  assert.equal(missingResponse.status, 404);

  const invalidResponse = await fetch(
    `http://127.0.0.1:${port}/api/analyses/not-a-mongo-id`,
  );
  assert.equal(invalidResponse.status, 400);
});

test('returns a generic server error when the history database query fails', async (t) => {
  const query = createQuery([]);
  query.query.exec = async () => {
    throw new Error('Database details should not be returned.');
  };
  t.mock.method(AnalysisHistory, 'find', () => query.query);
  t.mock.method(AnalysisHistory, 'countDocuments', async () => 0);
  t.mock.method(console, 'error', () => {});

  const port = await getServerPort();
  const response = await fetch(`http://127.0.0.1:${port}/api/analyses`);

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    message: 'Unable to list analysis history.',
  });
});

test.after(async () => {
  if (server.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
});
