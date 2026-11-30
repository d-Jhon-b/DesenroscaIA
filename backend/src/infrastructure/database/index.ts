import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { AppError } from '../../presentation/middlewares/errorHandler';
import { env } from '../config/env';
import * as schema from './schema';

export type AppDatabase = NeonHttpDatabase<typeof schema>;

let dbInstance: AppDatabase | null = null;

export function getDb(): AppDatabase {
  if (!env.DATABASE_URL) {
    console.error(
      '[DB ERROR] DATABASE_URL está vazia! Verifique se DATABASE_URL foi configurada nas Environment Variables do projeto na Vercel e faça um Redeploy.'
    );
    throw new AppError(
      'Banco de dados não configurado no servidor (DATABASE_URL ausente nas variáveis de ambiente).',
      503,
      'DATABASE_NOT_CONFIGURED'
    );
  }

  if (!dbInstance) {
    try {
      const sql = neon(env.DATABASE_URL);
      dbInstance = drizzle(sql, { schema });
      console.info('[DB] Conexão Neon HTTP inicializada com sucesso.');
    } catch (error) {
      console.error(
        '[DB ERROR] Falha ao inicializar driver Neon com a DATABASE_URL fornecida:',
        error
      );
      throw new AppError(
        'Formato inválido na URL de conexão com o banco de dados (DATABASE_URL).',
        503,
        'DATABASE_INVALID_URL'
      );
    }
  }

  return dbInstance;
}
