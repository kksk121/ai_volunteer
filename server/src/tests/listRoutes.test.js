const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const prisma = require('../utils/prisma');

function request(path) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const port = server.address().port;
      fetch(`http://127.0.0.1:${port}${path}`)
        .then(async (res) => ({ status: res.status, body: await res.json() }))
        .then(resolve)
        .catch(reject)
        .finally(() => server.close());
    });
  });
}

test('GET /api/schools returns compatible list response', async () => {
  const school = await prisma.school.upsert({
    where: { schoolCode: 'T-LIST-001' },
    update: {},
    create: {
      schoolCode: 'T-LIST-001',
      name: '列表测试大学',
      province: '广东',
      city: '广州',
      type: '综合',
      level: '普通本科',
      ownership: '公办'
    }
  });
  const res = await request('/api/schools?keyword=列表测试');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.items.some((item) => item.id === school.id));
});

test('GET /api/majors returns compatible list response', async () => {
  const major = await prisma.major.upsert({
    where: { majorCode: 'T080000' },
    update: {},
    create: {
      majorCode: 'T080000',
      name: '列表测试专业',
      category: '工学',
      discipline: '测试类',
      degree: '工学学士',
      duration: '4年'
    }
  });
  const res = await request('/api/majors?keyword=列表测试');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.items.some((item) => item.id === major.id));
});

test.after(async () => {
  await prisma.$disconnect();
});

