const { z } = require('zod');

const rankConvertSchema = z.object({
  province: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100),
  subjectType: z.string().min(1),
  score: z.coerce.number().int().min(0).max(750),
  rank: z.coerce.number().int().positive().optional()
});

const recommendationSchema = z.object({
  province: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100),
  subjectType: z.string().min(1),
  score: z.coerce.number().int().min(0).max(750),
  rank: z.coerce.number().int().positive().optional(),
  batch: z.string().min(1),
  riskPreference: z.enum(['conservative', 'balanced', 'aggressive']).default('balanced'),
  preferences: z.object({
    cities: z.array(z.string()).optional().default([]),
    majorKeywords: z.array(z.string()).optional().default([]),
    schoolLevels: z.array(z.string()).optional().default([]),
    publicOnly: z.boolean().optional().default(false),
    acceptPrivate: z.boolean().optional().default(true),
    acceptCooperation: z.boolean().optional().default(true),
    maxTuition: z.coerce.number().int().positive().nullable().optional(),
    obeyAdjustment: z.boolean().optional().default(true),
    blockedRegions: z.array(z.string()).optional().default([]),
    blockedMajorKeywords: z.array(z.string()).optional().default([])
  }).optional().default({})
});

const schemeSchema = z.object({
  userId: z.string().min(1),
  title: z.string().min(1),
  province: z.string().optional(),
  year: z.coerce.number().int().optional(),
  subjectType: z.string().optional(),
  score: z.coerce.number().int().min(0).max(750).optional(),
  rank: z.coerce.number().int().positive().optional(),
  riskPreference: z.string().optional(),
  items: z.array(z.any()).default([])
});

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.path.join('.') + ': ' + issue.message).join('; ');
    const err = new Error(message);
    err.statusCode = 400;
    throw err;
  }
  return result.data;
}

module.exports = {
  parse,
  rankConvertSchema,
  recommendationSchema,
  schemeSchema
};
