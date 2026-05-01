const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const prisma = require('../utils/prisma');

function post(path, body) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const port = server.address().port;
      fetch(`http://127.0.0.1:${port}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify(body)
      })
        .then(async (res) => ({ status: res.status, body: await res.json() }))
        .then(resolve)
        .catch(reject)
        .finally(() => server.close());
    });
  });
}

test('default recommendation params return non-empty items', async () => {
  const res = await post('/api/recommendations', {
    province: '广东',
    year: 2025,
    subjectType: '物理类',
    score: 585,
    batch: '本科批',
    riskPreference: 'balanced'
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.summary.totalCount > 0);
  assert.ok(res.body.items.length > 0);
});

test.after(async () => {
  await prisma.$disconnect();
});

