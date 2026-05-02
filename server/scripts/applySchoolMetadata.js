const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_FILE = path.resolve(__dirname, '../../data/import_ready/schools_metadata_zhejiang_template.csv');
const EMPTY_VALUES = new Set(['', '待补充', '未知', 'null', 'undefined']);
const UPDATABLE_FIELDS = ['name', 'province', 'city', 'type', 'level', 'ownership', 'tags'];

function parseArgs(argv) {
  const overwrite = argv.includes('--overwrite');
  const fileArg = argv.find((arg) => arg !== '--overwrite');
  return {
    overwrite,
    filePath: path.resolve(process.cwd(), fileArg || DEFAULT_FILE)
  };
}

function isEmpty(value) {
  return value === null || value === undefined || EMPTY_VALUES.has(String(value).trim());
}

function normalizeRow(row) {
  return {
    schoolId: (row.schoolId || '').trim(),
    schoolCode: (row.schoolCode || '').trim(),
    name: (row.schoolName || '').trim(),
    province: (row.province || '').trim(),
    city: (row.city || '').trim(),
    type: (row.type || '').trim(),
    level: (row.level || '').trim(),
    ownership: (row.ownership || '').trim(),
    tags: (row.tags || '').trim()
  };
}

function buildUpdateData(school, row, overwrite) {
  const data = {};
  UPDATABLE_FIELDS.forEach((field) => {
    const nextValue = row[field];
    if (isEmpty(nextValue)) return;
    if (overwrite || isEmpty(school[field])) {
      data[field] = nextValue;
    }
  });
  return data;
}

async function findSchool(row) {
  if (row.schoolId) {
    const byId = await prisma.school.findUnique({ where: { id: row.schoolId } });
    if (byId) return byId;
  }
  if (row.schoolCode) {
    return prisma.school.findUnique({ where: { schoolCode: row.schoolCode } });
  }
  return null;
}

async function main() {
  const { filePath, overwrite } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(filePath)) {
    throw new Error(`metadata CSV not found: ${filePath}`);
  }

  const records = parse(fs.readFileSync(filePath, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  const stats = {
    input: records.length,
    matched: 0,
    updated: 0,
    unchanged: 0,
    missingSchool: 0
  };

  for (const record of records) {
    const row = normalizeRow(record);
    const school = await findSchool(row);
    if (!school) {
      stats.missingSchool += 1;
      continue;
    }

    stats.matched += 1;
    const data = buildUpdateData(school, row, overwrite);
    if (!Object.keys(data).length) {
      stats.unchanged += 1;
      continue;
    }

    await prisma.school.update({ where: { id: school.id }, data });
    stats.updated += 1;
  }

  console.log(`[school-metadata] file=${filePath}`);
  console.log(`[school-metadata] overwrite=${overwrite}`);
  console.log(`[school-metadata] input=${stats.input} matched=${stats.matched} updated=${stats.updated} unchanged=${stats.unchanged} missingSchool=${stats.missingSchool}`);
}

main()
  .catch((error) => {
    console.error('[school-metadata] failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
