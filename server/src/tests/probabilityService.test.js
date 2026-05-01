const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateAdmissionProbability,
  classifyRisk
} = require('../services/probabilityService');

test('calculateAdmissionProbability uses rank advantage and adjustments', () => {
  const result = calculateAdmissionProbability(
    {
      rank: 28500,
      subjectType: '物理类',
      preferences: {
        cities: ['广州'],
        majorKeywords: ['软件'],
        publicOnly: true,
        acceptPrivate: false,
        acceptCooperation: false,
        maxTuition: 10000
      }
    },
    [
      { minRank: 31200, planCount: 30 },
      { minRank: 29800, planCount: 28 },
      { minRank: 30500, planCount: 28 }
    ],
    { planCount: 36, majorName: '软件工程', subjectRequirement: '物理+化学', tuition: 6850, remarks: '' },
    { city: '广州', ownership: '公办', level: '双一流' },
    { name: '软件工程' }
  );
  assert.equal(result.excluded, undefined);
  assert.equal(result.avgMinRank, 30500);
  assert.ok(result.probability >= 70);
});

test('classifyRisk returns expected buckets', () => {
  assert.equal(classifyRisk(90).riskType, 'safe');
  assert.equal(classifyRisk(76).riskType, 'stable');
  assert.equal(classifyRisk(50).riskType, 'sprint');
  assert.equal(classifyRisk(25).riskType, 'high_sprint');
  assert.equal(classifyRisk(10).riskType, 'not_recommended');
});

