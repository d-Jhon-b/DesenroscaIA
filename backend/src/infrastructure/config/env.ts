import 'dotenv/config';
import { z } from 'zod';

const DEFAULT_DEV_JWT_SECRET = 'dev-only-secret-change-in-production-123456';

function stripQuotes(value: string): string {
  const trimmed = value.trim().replace(/,+$/, '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3333),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:8080')
    .transform(stripQuotes),
  VERCEL_URL: z.string().optional().default('').transform(stripQuotes),
  VERCEL_PROJECT_PRODUCTION_URL: z
    .string()
    .optional()
    .default('')
    .transform(stripQuotes),
  DATABASE_URL: z.string().optional().default('').transform(stripQuotes),
  JWT_SECRET: z
    .string()
    .min(16)
    .default(DEFAULT_DEV_JWT_SECRET)
    .transform(stripQuotes),
  JWT_EXPIRES_IN: z.string().default('7d').transform(stripQuotes),
  GEMINI_API_KEY: z.string().optional().default('').transform(stripQuotes),
  GEMINI_FAST_MODEL: z.string().default('gemini-4-hydrogen').transform(stripQuotes),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash').transform(stripQuotes),
  GROQ_API_KEY: z.string().optional().default('').transform(stripQuotes),
  GROQ_MODEL: z.string().default('openai/gpt-oss-20b').transform(stripQuotes),
  AI_PRIMARY_PROVIDER: z
    .string()
    .default('gemini')
    .transform((value) => stripQuotes(value).toLowerCase())
    .pipe(z.enum(['gemini', 'groq'])),
  AI_DAILY_LIMIT_PER_USER: z.coerce.number().int().positive().default(3),
  FIREBASE_PROJECT_ID: z.string().optional().default('').transform(stripQuotes),
  PRIVATE_API_BREVO_KEY: z.string().optional().default('').transform(stripQuotes),
  BREVO_API_KEY: z.string().optional().default('').transform(stripQuotes),
  BREVO_SENDER_EMAIL: z.string().optional().default('').transform(stripQuotes),
  BREVO_SENDER_NAME: z.string().default('DesenroscaIA').transform(stripQuotes),
  APP_PUBLIC_URL: z
    .string()
    .default('https://desenroscaia.vercel.app')
    .transform(stripQuotes),
  CRON_SECRET: z.string().optional().default('').transform(stripQuotes),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    '[ENV ERROR] Variáveis de ambiente inválidas:',
    parsed.error.flatten().fieldErrors
  );
  throw new Error('Falha ao validar variáveis de ambiente do backend.');
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_SECRET === DEFAULT_DEV_JWT_SECRET
) {
  console.warn(
    '[SECURITY WARN] JWT_SECRET padrão detectado em produção. Configure um JWT_SECRET exclusivo nas Environment Variables da Vercel.'
  );
}

console.info('[BOOT] Configuração carregada:', {
  nodeEnv: parsed.data.NODE_ENV,
  databaseConfigured: Boolean(parsed.data.DATABASE_URL),
  geminiConfigured: Boolean(parsed.data.GEMINI_API_KEY),
  geminiFastModel: parsed.data.GEMINI_FAST_MODEL,
  geminiModel: parsed.data.GEMINI_MODEL,
  groqConfigured: Boolean(parsed.data.GROQ_API_KEY),
  brevoConfigured: Boolean(
    (parsed.data.PRIVATE_API_BREVO_KEY || parsed.data.BREVO_API_KEY) &&
      parsed.data.BREVO_SENDER_EMAIL
  ),
  aiDailyLimitPerUser: parsed.data.AI_DAILY_LIMIT_PER_USER,
  vercelUrl: parsed.data.VERCEL_URL || null,
  vercelProductionUrl: parsed.data.VERCEL_PROJECT_PRODUCTION_URL || null,
});

export const env = parsed.data;
