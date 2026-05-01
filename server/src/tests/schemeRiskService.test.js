const test = require('node:test');
const assert = require('node:assert/strict');
const { checkSchemeRisk, generateSchemeStrategy } = require('../services/schemeRiskService');

test('generateSchemeStrategy maps preferences', () => {
  assert.match(generateSchemeStrategy('balanced').label, /20%冲刺/);
  assert.match(generateSchemeStrategy('conservative').label, /50%保底/);
  assert.match(generateSchemeStrategy('aggressive').label, /35%冲刺/);
});

test('checkSchemeRisk warns when no safe option exists', () => {
  const result = checkSchemeRisk([
    { riskType: 'sprint', city: '广州', majorName: '软件工程' },
    { riskType: 'stable', city: '广州', majorName: '计算机科学与技术' }
  ]);
  assert.equal(result.ok, false);
  assert.ok(result.warnings.some((warning) => warning.includes('缺少保底')));
});

