require('dotenv').config();
const { runImport } = require('../src/services/importService');
const prisma = require('../src/utils/prisma');

async function main() {
  const [type, filePath] = process.argv.slice(2);
  if (!type || !filePath) {
    console.error('Usage: node scripts/importCsv.js <type> <filePath>');
    process.exit(1);
  }
  const count = await runImport(type, filePath);
  console.log(JSON.stringify({ ok: true, type, count }, null, 2));
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

