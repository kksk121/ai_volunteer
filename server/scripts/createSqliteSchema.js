require('dotenv').config();
const prisma = require('../src/utils/prisma');

const statements = [
  `CREATE TABLE IF NOT EXISTS Province (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    examMode TEXT,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ScoreSegment (
    id TEXT PRIMARY KEY NOT NULL,
    province TEXT NOT NULL,
    year INTEGER NOT NULL,
    subjectType TEXT NOT NULL,
    score INTEGER NOT NULL,
    countAtScore INTEGER NOT NULL,
    cumulativeRank INTEGER NOT NULL,
    sourceUrl TEXT,
    createdAt DATETIME NOT NULL,
    UNIQUE(province, year, subjectType, score)
  )`,
  `CREATE INDEX IF NOT EXISTS ScoreSegment_province_year_subjectType_idx ON ScoreSegment(province, year, subjectType)`,
  `CREATE TABLE IF NOT EXISTS BatchLine (
    id TEXT PRIMARY KEY NOT NULL,
    province TEXT NOT NULL,
    year INTEGER NOT NULL,
    subjectType TEXT NOT NULL,
    batch TEXT NOT NULL,
    controlLine INTEGER NOT NULL,
    sourceUrl TEXT,
    createdAt DATETIME NOT NULL,
    UNIQUE(province, year, subjectType, batch)
  )`,
  `CREATE TABLE IF NOT EXISTS School (
    id TEXT PRIMARY KEY NOT NULL,
    schoolCode TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    province TEXT NOT NULL,
    city TEXT NOT NULL,
    type TEXT,
    level TEXT,
    ownership TEXT NOT NULL,
    tags TEXT,
    officialWebsite TEXT,
    description TEXT,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS Major (
    id TEXT PRIMARY KEY NOT NULL,
    majorCode TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT,
    discipline TEXT,
    degree TEXT,
    duration TEXT,
    description TEXT,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS AdmissionHistory (
    id TEXT PRIMARY KEY NOT NULL,
    province TEXT NOT NULL,
    year INTEGER NOT NULL,
    batch TEXT NOT NULL,
    subjectType TEXT NOT NULL,
    schoolId TEXT NOT NULL,
    majorId TEXT NOT NULL,
    majorGroupCode TEXT NOT NULL DEFAULT '',
    majorGroupName TEXT,
    minScore INTEGER,
    minRank INTEGER NOT NULL,
    avgScore INTEGER,
    avgRank INTEGER,
    maxScore INTEGER,
    planCount INTEGER NOT NULL,
    tuition INTEGER,
    subjectRequirement TEXT,
    remarks TEXT,
    sourceUrl TEXT,
    createdAt DATETIME NOT NULL,
    FOREIGN KEY (schoolId) REFERENCES School(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (majorId) REFERENCES Major(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE(province, year, batch, subjectType, schoolId, majorId, majorGroupCode)
  )`,
  `CREATE INDEX IF NOT EXISTS AdmissionHistory_province_year_batch_subjectType_idx ON AdmissionHistory(province, year, batch, subjectType)`,
  `CREATE TABLE IF NOT EXISTS AdmissionPlan (
    id TEXT PRIMARY KEY NOT NULL,
    province TEXT NOT NULL,
    year INTEGER NOT NULL,
    batch TEXT NOT NULL,
    subjectType TEXT NOT NULL,
    schoolId TEXT NOT NULL,
    majorId TEXT NOT NULL,
    majorGroupCode TEXT NOT NULL DEFAULT '',
    majorName TEXT NOT NULL,
    planCount INTEGER NOT NULL,
    subjectRequirement TEXT,
    tuition INTEGER,
    duration TEXT,
    campus TEXT,
    remarks TEXT,
    sourceUrl TEXT,
    createdAt DATETIME NOT NULL,
    FOREIGN KEY (schoolId) REFERENCES School(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY (majorId) REFERENCES Major(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE(province, year, batch, subjectType, schoolId, majorId, majorGroupCode)
  )`,
  `CREATE INDEX IF NOT EXISTS AdmissionPlan_province_year_batch_subjectType_idx ON AdmissionPlan(province, year, batch, subjectType)`,
  `CREATE TABLE IF NOT EXISTS VolunteerScheme (
    id TEXT PRIMARY KEY NOT NULL,
    userId TEXT NOT NULL,
    title TEXT NOT NULL,
    province TEXT,
    year INTEGER,
    subjectType TEXT,
    score INTEGER,
    rank INTEGER,
    riskPreference TEXT,
    itemsJson TEXT NOT NULL,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS VolunteerScheme_userId_idx ON VolunteerScheme(userId)`,
  `CREATE TABLE IF NOT EXISTS UserProfile (
    id TEXT PRIMARY KEY NOT NULL,
    openid TEXT NOT NULL UNIQUE,
    province TEXT,
    subjectType TEXT,
    score INTEGER,
    rank INTEGER,
    preferencesJson TEXT,
    createdAt DATETIME NOT NULL,
    updatedAt DATETIME NOT NULL
  )`
];

async function main() {
  for (const statement of statements) {
    await prisma.$executeRawUnsafe(statement);
  }
  console.log('SQLite schema is ready.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

