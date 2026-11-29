import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { env } from '../config/env';
import * as schema from './schema';

export type AppDatabase = NeonHttpDatabase<typeof schema>;

let dbInstance: AppDatabase | null = null;

export function getDb(): AppDatabase {
  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL não configurada. Consulte Docs/03-api-keys-e-servicos-free.md para configurar o Neon PostgreSQL.'
    );
  }

  if (!dbInstance) {
    const sql = neon(env.DATABASE_URL);
    dbInstance = drizzle(sql, { schema });
  }

  return dbInstance;
}
