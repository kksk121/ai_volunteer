const fs = require('fs');
const path = require('path');
const { readCsv } = require('../../server/src/utils/csv');
const prisma = require('../../server/src/utils/prisma');

const ROOT = path.resolve(__dirname, '..', '..');
const CLEANED_HISTORY = path.join(ROOT, 'data/cleaned/zhejiang/admission_history/admission_history_zhejiang_2025_segment1.csv');
const IMPORT_HISTORY = path.join(ROOT, 'data/import_ready/admission_history_zhejiang_2025_segment1_real.csv');
const IMPORT_SCORE_SEGMENTS = path.join(ROOT, 'data/import_ready/score_segments_zhejiang_2025_real.csv');

const OUT_PLANS = path.join(ROOT, 'data/import_ready/admission_plans_zhejiang_2025_derived.csv');
const OUT_HISTORY_NORMALIZED = path.join(ROOT, 'data/import_ready/admission_history_zhejiang_2025_segment1_real_normalized.csv');
const OUT_SCORE_SEGMENTS_NORMALIZED = path.join(ROOT, 'data/import_ready/score_segments_zhejiang_2025_real_normalized.csv');
const OUT_UNRANKED = path.join(ROOT, 'data/cleaned/zhejiang/admission_history_unranked_zhejiang_2025.csv');

const SOURCE_TYPE = 'derived_from_admission_history';
const REMARKS = 'derived_from_2025_admission_history';

function writeCsv(filePath, rows, columns) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const escapeCell = (value) => {
    const text = value === undefined || value === null ? '' : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const content = [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => escapeCell(row[column])).join(','))
  ].join('\n');
  fs.writeFileSync(filePath, `${content}\n`, 'utf8');
}

async function loadSchoolIdByCode() {
  const schools = await prisma.school.findMany({ select: { id: true, schoolCode: true } });
  return new Map(schools.map((school) => [school.schoolCode, school.id]));
}

async function main() {
  const schoolIdByCode = await loadSchoolIdByCode();
  const cleanedRows = readCsv(CLEANED_HISTORY);
  const rankedCleanedRows = cleanedRows.filter((row) => row.min_rank);
  const unrankedRows = cleanedRows.filter((row) => !row.min_rank);

  const plans = rankedCleanedRows.map((row) => {
    const schoolCode = row.admission_school_code;
    const majorCode = row.admission_major_code;
    return {
      province: '浙江',
      year: '2025',
      batch: '普通类第一段',
      subjectType: '普通类',
      schoolId: schoolIdByCode.get(schoolCode) || '',
      schoolCode,
      schoolName: row.school_name,
      majorId: `ZJ${schoolCode}_${majorCode}`,
      majorCode: `ZJ${schoolCode}_${majorCode}`,
      majorName: row.major_name,
      majorGroupCode: '',
      majorGroupName: '',
      planCount: row.plan_count || '0',
      subjectRequirement: '',
      tuition: '',
      duration: '',
      campus: '',
      remarks: REMARKS,
      sourceUrl: row.source_url,
      sourceType: SOURCE_TYPE
    };
  });

  const importHistoryRows = readCsv(IMPORT_HISTORY).map((row) => ({
    ...row,
    subjectType: '普通类'
  }));

  const scoreSegmentRows = readCsv(IMPORT_SCORE_SEGMENTS).map((row) => ({
    ...row,
    subjectType: '普通类'
  }));

  const unranked = unrankedRows.map((row) => ({
    ...row,
    isUnranked: 'true',
    excludeFromRecommendation: 'true',
    excludeReason: 'minRank_missing'
  }));

  writeCsv(OUT_PLANS, plans, [
    'province',
    'year',
    'batch',
    'subjectType',
    'schoolId',
    'schoolCode',
    'schoolName',
    'majorId',
    'majorCode',
    'majorName',
    'majorGroupCode',
    'majorGroupName',
    'planCount',
    'subjectRequirement',
    'tuition',
    'duration',
    'campus',
    'remarks',
    'sourceUrl',
    'sourceType'
  ]);

  writeCsv(OUT_HISTORY_NORMALIZED, importHistoryRows, [
    'province',
    'year',
    'batch',
    'subjectType',
    'schoolCode',
    'majorCode',
    'majorGroupCode',
    'majorGroupName',
    'minScore',
    'minRank',
    'avgScore',
    'avgRank',
    'maxScore',
    'planCount',
    'tuition',
    'subjectRequirement',
    'remarks',
    'sourceUrl'
  ]);

  writeCsv(OUT_SCORE_SEGMENTS_NORMALIZED, scoreSegmentRows, [
    'province',
    'year',
    'subjectType',
    'score',
    'countAtScore',
    'cumulativeRank',
    'sourceUrl'
  ]);

  writeCsv(OUT_UNRANKED, unranked, [
    ...Object.keys(cleanedRows[0]),
    'isUnranked',
    'excludeFromRecommendation',
    'excludeReason'
  ]);

  console.log(JSON.stringify({
    plans: plans.length,
    normalizedHistory: importHistoryRows.length,
    normalizedScoreSegments: scoreSegmentRows.length,
    unranked: unranked.length,
    files: {
      plans: OUT_PLANS,
      normalizedHistory: OUT_HISTORY_NORMALIZED,
      normalizedScoreSegments: OUT_SCORE_SEGMENTS_NORMALIZED,
      unranked: OUT_UNRANKED
    }
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
