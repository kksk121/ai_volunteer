require('dotenv').config();
const prisma = require('../src/utils/prisma');

const province = { code: 'guangdong', name: '广东', examMode: '新高考3+1+2' };

const schools = [
  ['S1001', '岭南示例大学', '广东', '广州', '综合', '双一流', '公办', '综合,理工'],
  ['S1002', '南粤科技大学', '广东', '深圳', '理工', '211', '公办', '理工,计算机'],
  ['S1003', '珠江师范大学', '广东', '广州', '师范', '公办本科', '公办', '师范,文理'],
  ['S1004', '湾区工业大学', '广东', '佛山', '理工', '普通本科', '公办', '工科,制造'],
  ['S1005', '华南健康医学院', '广东', '广州', '医药', '普通本科', '公办', '医学'],
  ['S1006', '东江财经大学', '广东', '惠州', '财经', '公办本科', '公办', '财经,管理'],
  ['S1007', '西湖数字学院', '浙江', '杭州', '理工', '普通本科', '民办', '数字技术'],
  ['S1008', '鹏城职业技术大学', '广东', '深圳', '应用型', '普通本科', '公办', '应用型'],
  ['S1009', '海丝外语大学', '福建', '厦门', '语言', '普通本科', '公办', '语言,经贸'],
  ['S1010', '大湾区联合学院', '广东', '珠海', '综合', '普通本科', '民办', '中外合作']
];

const majors = [
  ['M080901', '计算机科学与技术', '工学', '计算机类', '工学学士', '4年'],
  ['M080902', '软件工程', '工学', '计算机类', '工学学士', '4年'],
  ['M080717', '人工智能', '工学', '电子信息类', '工学学士', '4年'],
  ['M080601', '电气工程及其自动化', '工学', '电气类', '工学学士', '4年'],
  ['M100201', '临床医学', '医学', '临床医学类', '医学学士', '5年'],
  ['M030101', '法学', '法学', '法学类', '法学学士', '4年'],
  ['M020301', '金融学', '经济学', '金融学类', '经济学学士', '4年'],
  ['M120203', '会计学', '管理学', '工商管理类', '管理学学士', '4年'],
  ['M050201', '英语', '文学', '外国语言文学类', '文学学士', '4年'],
  ['M040101', '教育学', '教育学', '教育学类', '教育学学士', '4年'],
  ['M080202', '机械设计制造及其自动化', '工学', '机械类', '工学学士', '4年'],
  ['M120901', '旅游管理', '管理学', '旅游管理类', '管理学学士', '4年']
];

const schoolMajorMap = [
  ['S1001', ['M080901', 'M030101', 'M020301', 'M080717']],
  ['S1002', ['M080901', 'M080902', 'M080717', 'M080601']],
  ['S1003', ['M040101', 'M050201', 'M030101']],
  ['S1004', ['M080601', 'M080202', 'M080902']],
  ['S1005', ['M100201', 'M080717', 'M120203']],
  ['S1006', ['M020301', 'M120203', 'M030101']],
  ['S1007', ['M080901', 'M080902', 'M080717']],
  ['S1008', ['M080202', 'M080902', 'M120901']],
  ['S1009', ['M050201', 'M020301', 'M120901']],
  ['S1010', ['M080901', 'M020301', 'M120203']]
];

function minRankBase(schoolIndex, majorIndex) {
  return 19000 + schoolIndex * 3600 + majorIndex * 1800;
}

function minScoreFromRank(rank) {
  return Math.max(450, 655 - Math.round(rank / 900));
}

function subjectRequirement(majorCode) {
  if (['M080901', 'M080902', 'M080717', 'M080601', 'M100201', 'M080202'].includes(majorCode)) return '物理+化学';
  return '不限';
}

async function main() {
  await prisma.province.upsert({
    where: { code: province.code },
    update: province,
    create: province
  });

  for (const [schoolCode, name, schoolProvince, city, type, level, ownership, tags] of schools) {
    await prisma.school.upsert({
      where: { schoolCode },
      update: {
        name,
        province: schoolProvince,
        city,
        type,
        level,
        ownership,
        tags,
        officialWebsite: 'https://example.edu.cn',
        description: 'mock/sample 示例院校，用于本地演示和算法验证。'
      },
      create: {
        schoolCode,
        name,
        province: schoolProvince,
        city,
        type,
        level,
        ownership,
        tags,
        officialWebsite: 'https://example.edu.cn',
        description: 'mock/sample 示例院校，用于本地演示和算法验证。'
      }
    });
  }

  for (const [majorCode, name, category, discipline, degree, duration] of majors) {
    await prisma.major.upsert({
      where: { majorCode },
      update: {
        name,
        category,
        discipline,
        degree,
        duration,
        description: `${name} mock/sample 专业说明，正式上线需替换为教育部专业目录和高校公开资料。`
      },
      create: {
        majorCode,
        name,
        category,
        discipline,
        degree,
        duration,
        description: `${name} mock/sample 专业说明，正式上线需替换为教育部专业目录和高校公开资料。`
      }
    });
  }

  await prisma.batchLine.upsert({
    where: {
      province_year_subjectType_batch: {
        province: 'guangdong',
        year: 2025,
        subjectType: '物理类',
        batch: '本科批'
      }
    },
    update: { controlLine: 442, sourceUrl: 'mock://sample' },
    create: {
      province: 'guangdong',
      year: 2025,
      subjectType: '物理类',
      batch: '本科批',
      controlLine: 442,
      sourceUrl: 'mock://sample'
    }
  });

  for (let score = 680; score >= 430; score -= 5) {
    const cumulativeRank = Math.max(800, Math.round((700 - score) * 780 + 900));
    await prisma.scoreSegment.upsert({
      where: {
        province_year_subjectType_score: {
          province: 'guangdong',
          year: 2025,
          subjectType: '物理类',
          score
        }
      },
      update: { countAtScore: 780, cumulativeRank, sourceUrl: 'mock://sample' },
      create: {
        province: 'guangdong',
        year: 2025,
        subjectType: '物理类',
        score,
        countAtScore: 780,
        cumulativeRank,
        sourceUrl: 'mock://sample'
      }
    });
  }

  await prisma.scoreSegment.upsert({
    where: {
      province_year_subjectType_score: {
        province: 'guangdong',
        year: 2025,
        subjectType: '物理类',
        score: 585
      }
    },
    update: { countAtScore: 812, cumulativeRank: 28500, sourceUrl: 'mock://sample' },
    create: {
      province: 'guangdong',
      year: 2025,
      subjectType: '物理类',
      score: 585,
      countAtScore: 812,
      cumulativeRank: 28500,
      sourceUrl: 'mock://sample'
    }
  });

  for (const [schoolIndex, [schoolCode, majorCodes]] of schoolMajorMap.entries()) {
    const school = await prisma.school.findUnique({ where: { schoolCode } });
    for (const [majorIndex, majorCode] of majorCodes.entries()) {
      const major = await prisma.major.findUnique({ where: { majorCode } });
      const groupCode = `${200 + schoolIndex}`;
      const baseRank = minRankBase(schoolIndex, majorIndex);
      for (const year of [2022, 2023, 2024]) {
        const minRank = baseRank + (2024 - year) * 900 + (majorIndex % 2 === 0 ? -600 : 700);
        await prisma.admissionHistory.upsert({
          where: {
            province_year_batch_subjectType_schoolId_majorId_majorGroupCode: {
              province: 'guangdong',
              year,
              batch: '本科批',
              subjectType: '物理类',
              schoolId: school.id,
              majorId: major.id,
              majorGroupCode: groupCode
            }
          },
          update: {
            minScore: minScoreFromRank(minRank),
            minRank,
            avgScore: minScoreFromRank(minRank) + 5,
            avgRank: Math.max(1, minRank - 1200),
            maxScore: minScoreFromRank(minRank) + 15,
            planCount: 22 + majorIndex * 5,
            tuition: school.ownership === '民办' ? 28000 : 6850,
            subjectRequirement: subjectRequirement(majorCode),
            remarks: schoolCode === 'S1010' ? '中外合作方向，mock/sample' : 'mock/sample',
            sourceUrl: 'mock://sample'
          },
          create: {
            province: 'guangdong',
            year,
            batch: '本科批',
            subjectType: '物理类',
            schoolId: school.id,
            majorId: major.id,
            majorGroupCode: groupCode,
            majorGroupName: `${school.name}${groupCode}专业组`,
            minScore: minScoreFromRank(minRank),
            minRank,
            avgScore: minScoreFromRank(minRank) + 5,
            avgRank: Math.max(1, minRank - 1200),
            maxScore: minScoreFromRank(minRank) + 15,
            planCount: 22 + majorIndex * 5,
            tuition: school.ownership === '民办' ? 28000 : 6850,
            subjectRequirement: subjectRequirement(majorCode),
            remarks: schoolCode === 'S1010' ? '中外合作方向，mock/sample' : 'mock/sample',
            sourceUrl: 'mock://sample'
          }
        });
      }

      await prisma.admissionPlan.upsert({
        where: {
          province_year_batch_subjectType_schoolId_majorId_majorGroupCode: {
            province: 'guangdong',
            year: 2025,
            batch: '本科批',
            subjectType: '物理类',
            schoolId: school.id,
            majorId: major.id,
            majorGroupCode: groupCode
          }
        },
        update: {
          majorName: major.name,
          planCount: 26 + majorIndex * 6,
          subjectRequirement: subjectRequirement(majorCode),
          tuition: school.ownership === '民办' ? 28000 : 6850,
          duration: major.duration,
          campus: school.city,
          remarks: schoolCode === 'S1010' ? '中外合作方向，mock/sample' : 'mock/sample',
          sourceUrl: 'mock://sample'
        },
        create: {
          province: 'guangdong',
          year: 2025,
          batch: '本科批',
          subjectType: '物理类',
          schoolId: school.id,
          majorId: major.id,
          majorGroupCode: groupCode,
          majorName: major.name,
          planCount: 26 + majorIndex * 6,
          subjectRequirement: subjectRequirement(majorCode),
          tuition: school.ownership === '民办' ? 28000 : 6850,
          duration: major.duration,
          campus: school.city,
          remarks: schoolCode === 'S1010' ? '中外合作方向，mock/sample' : 'mock/sample',
          sourceUrl: 'mock://sample'
        }
      });
    }
  }

  console.log('Seed completed: mock/sample data inserted.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
