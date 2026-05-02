require('dotenv').config();
const prisma = require('../src/utils/prisma');

async function main() {
  const where = {
    province: '浙江',
    year: 2025,
    sourceType: null
  };
  const pending = await prisma.admissionHistory.count({ where });
  console.log(`[fix:zhejiang-2025-source] pending=${pending}`);
  const result = await prisma.admissionHistory.updateMany({
    where,
    data: { sourceType: 'officialAdmissionHistory' }
  });
  console.log(`[fix:zhejiang-2025-source] updated=${result.count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
