import 'dotenv/config';
import { z } from 'zod';

const DEFAULT_DEV_JWT_SECRET = 'dev-only-secret-change-in-production-123456';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(3333),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    CORS_ORIGIN: z.string().default('http://localhost:5173,http://localhost:8080'),
    VERCEL_URL: z.string().optional().default(''),
    VERCEL_PROJECT_PRODUCTION_URL: z.string().optional().default(''),
    DATABASE_URL: z.string().optional().default(''),
    JWT_SECRET: z.string().min(16).default(DEFAULT_DEV_JWT_SECRET),
    JWT_EXPIRES_IN: z.string().default('7d'),
    GEMINI_API_KEY: z.string().optional().default(''),
    GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
    GROQ_API_KEY: z.string().optional().default(''),
    GROQ_MODEL: z.string().default('openai/gpt-oss-20b'),
  })
  .superRefine((data, ctx) => {
    if (
      data.NODE_ENV === 'production' &&
      data.JWT_SECRET === DEFAULT_DEV_JWT_SECRET
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message:
          'Em produção (NODE_ENV=production), defina um JWT_SECRET exclusivo e seguro.',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
