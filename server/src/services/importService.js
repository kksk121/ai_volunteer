const path = require('path');
const prisma = require('../utils/prisma');
const { readCsv } = require('../utils/csv');
const logger = require('../utils/logger');

function toInt(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  return Number.parseInt(value, 10);
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['true', '1', 'yes', '是'].includes(String(value).trim().toLowerCase());
}

function warnIfMissingSource(row, index) {
  if (!row.sourceUrl) logger.warn('sourceUrl 为空，演示数据允许导入', { row: index + 1 });
}

function validateScore(score, index) {
  if (score < 0 || score > 750) throw new Error(`第 ${index + 1} 行分数必须在 0-750`);
}

async function importProvinces(filePath) {
  const rows = readCsv(filePath);
  for (const row of rows) {
    await prisma.province.upsert({
      where: { code: row.code },
      update: { name: row.name, examMode: row.examMode },
      create: { code: row.code, name: row.name, examMode: row.examMode }
    });
  }
  return rows.length;
}

async function importScoreSegments(filePath) {
  const rows = readCsv(filePath);
  for (const [index, row] of rows.entries()) {
    const score = toInt(row.score);
    const cumulativeRank = toInt(row.cumulativeRank);
    validateScore(score, index);
    if (cumulativeRank <= 0) throw new Error(`第 ${index + 1} 行位次必须大于 0`);
    warnIfMissingSource(row, index);
    await prisma.scoreSegment.upsert({
      where: {
        province_year_subjectType_score: {
          province: row.province,
          year: toInt(row.year),
          subjectType: row.subjectType,
          score
        }
      },
      update: {
        countAtScore: toInt(row.countAtScore),
        cumulativeRank,
        sourceUrl: row.sourceUrl || null
      },
      create: {
        province: row.province,
        year: toInt(row.year),
        subjectType: row.subjectType,
        score,
        countAtScore: toInt(row.countAtScore),
        cumulativeRank,
        sourceUrl: row.sourceUrl || null
      }
    });
  }
  return rows.length;
}

async function importBatchLines(filePath) {
  const rows = readCsv(filePath);
  for (const [index, row] of rows.entries()) {
    warnIfMissingSource(row, index);
    await prisma.batchLine.upsert({
      where: {
        province_year_subjectType_batch: {
          province: row.province,
          year: toInt(row.year),
          subjectType: row.subjectType,
          batch: row.batch
        }
      },
      update: { controlLine: toInt(row.controlLine), sourceUrl: row.sourceUrl || null },
      create: {
        province: row.province,
        year: toInt(row.year),
        subjectType: row.subjectType,
        batch: row.batch,
        controlLine: toInt(row.controlLine),
        sourceUrl: row.sourceUrl || null
      }
    });
  }
  return rows.length;
}

async function importSchools(filePath) {
  const rows = readCsv(filePath);
  for (const row of rows) {
    await prisma.school.upsert({
      where: { schoolCode: row.schoolCode },
      update: {
        name: row.name,
        province: row.province,
        city: row.city,
        type: row.type,
        level: row.level,
        ownership: row.ownership,
        tags: row.tags,
        officialWebsite: row.officialWebsite,
        description: row.description
      },
      create: row
    });
  }
  return rows.length;
}

async function importMajors(filePath) {
  const rows = readCsv(filePath);
  for (const row of rows) {
    await prisma.major.upsert({
      where: { majorCode: row.majorCode },
      update: row,
      create: row
    });
  }
  return rows.length;
}

async function resolveSchoolAndMajor(row, index) {
  const school = await prisma.school.findUnique({ where: { schoolCode: row.schoolCode } });
  const major = await prisma.major.findUnique({ where: { majorCode: row.majorCode } });
  if (!school) throw new Error(`第 ${index + 1} 行 schoolId/schoolCode 不存在：${row.schoolCode}`);
  if (!major) throw new Error(`第 ${index + 1} 行 majorId/majorCode 不存在：${row.majorCode}`);
  if (!row.subjectRequirement) logger.warn('subjectRequirement 为空', { row: index + 1 });
  warnIfMissingSource(row, index);
  return { school, major };
}

async function importHistory(filePath) {
  const rows = readCsv(filePath);
  for (const [index, row] of rows.entries()) {
    const { school, major } = await resolveSchoolAndMajor(row, index);
    const minRank = toInt(row.minRank);
    const planCount = toInt(row.planCount);
    if (minRank <= 0) throw new Error(`第 ${index + 1} 行位次必须大于 0`);
    if (planCount < 0) throw new Error(`第 ${index + 1} 行 planCount 必须大于等于 0`);
    await prisma.admissionHistory.upsert({
      where: {
        province_year_batch_subjectType_schoolId_majorId_majorGroupCode: {
          province: row.province,
          year: toInt(row.year),
          batch: row.batch,
          subjectType: row.subjectType,
          schoolId: school.id,
          majorId: major.id,
          majorGroupCode: row.majorGroupCode || ''
        }
      },
      update: {
        majorGroupName: row.majorGroupName,
        minScore: toInt(row.minScore, null),
        minRank,
        avgScore: toInt(row.avgScore, null),
        avgRank: toInt(row.avgRank, null),
        maxScore: toInt(row.maxScore, null),
        planCount,
        tuition: toInt(row.tuition, null),
        subjectRequirement: row.subjectRequirement || null,
        remarks: row.remarks || null,
        sourceUrl: row.sourceUrl || null,
        sourceType: row.sourceType || null,
        isUnranked: toBool(row.isUnranked),
        excludeFromRecommendation: toBool(row.excludeFromRecommendation),
        excludeReason: row.excludeReason || null
      },
      create: {
        province: row.province,
        year: toInt(row.year),
        batch: row.batch,
        subjectType: row.subjectType,
        schoolId: school.id,
        majorId: major.id,
        majorGroupCode: row.majorGroupCode || '',
        majorGroupName: row.majorGroupName,
        minScore: toInt(row.minScore, null),
        minRank,
        avgScore: toInt(row.avgScore, null),
        avgRank: toInt(row.avgRank, null),
        maxScore: toInt(row.maxScore, null),
        planCount,
        tuition: toInt(row.tuition, null),
        subjectRequirement: row.subjectRequirement || null,
        remarks: row.remarks || null,
        sourceUrl: row.sourceUrl || null,
        sourceType: row.sourceType || null,
        isUnranked: toBool(row.isUnranked),
        excludeFromRecommendation: toBool(row.excludeFromRecommendation),
        excludeReason: row.excludeReason || null
      }
    });
  }
  return rows.length;
}

async function importPlans(filePath) {
  const rows = readCsv(filePath);
  for (const [index, row] of rows.entries()) {
    const { school, major } = await resolveSchoolAndMajor(row, index);
    const planCount = toInt(row.planCount);
    if (planCount < 0) throw new Error(`第 ${index + 1} 行 planCount 必须大于等于 0`);
    await prisma.admissionPlan.upsert({
      where: {
        province_year_batch_subjectType_schoolId_majorId_majorGroupCode: {
          province: row.province,
          year: toInt(row.year),
          batch: row.batch,
          subjectType: row.subjectType,
          schoolId: school.id,
          majorId: major.id,
          majorGroupCode: row.majorGroupCode || ''
        }
      },
      update: {
        majorName: row.majorName || major.name,
        planCount,
        subjectRequirement: row.subjectRequirement || null,
        tuition: toInt(row.tuition, null),
        duration: row.duration || null,
        campus: row.campus || null,
        remarks: row.remarks || null,
        sourceUrl: row.sourceUrl || null,
        sourceType: row.sourceType || null
      },
      create: {
        province: row.province,
        year: toInt(row.year),
        batch: row.batch,
        subjectType: row.subjectType,
        schoolId: school.id,
        majorId: major.id,
        majorGroupCode: row.majorGroupCode || '',
        majorName: row.majorName || major.name,
        planCount,
        subjectRequirement: row.subjectRequirement || null,
        tuition: toInt(row.tuition, null),
        duration: row.duration || null,
        campus: row.campus || null,
        remarks: row.remarks || null,
        sourceUrl: row.sourceUrl || null,
        sourceType: row.sourceType || null
      }
    });
  }
  return rows.length;
}

const importers = {
  provinces: importProvinces,
  'score-segments': importScoreSegments,
  'batch-lines': importBatchLines,
  schools: importSchools,
  majors: importMajors,
  history: importHistory,
  plans: importPlans
};

async function runImport(type, filePath) {
  const importer = importers[type];
  if (!importer) throw new Error(`未知导入类型：${type}`);
  return importer(path.resolve(filePath));
}

module.exports = {
  runImport,
  importProvinces,
  importScoreSegments,
  importBatchLines,
  importSchools,
  importMajors,
  importHistory,
  importPlans
};
