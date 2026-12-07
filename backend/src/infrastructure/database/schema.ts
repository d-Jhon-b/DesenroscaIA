import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  authProvider: varchar('auth_provider', { length: 20 }).notNull().default('local'),
  firebaseUid: varchar('firebase_uid', { length: 128 }).unique(),
  avatarUrl: text('avatar_url'),
  emailVerified: boolean('email_verified').notNull().default(false),
  emailNotificationsEnabled: boolean('email_notifications_enabled')
    .notNull()
    .default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const triages = pgTable('triages', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 160 }).notNull(),
  rawInput: text('raw_input').notNull(),
  caveats: text('caveats'),
  contextType: varchar('context_type', { length: 20 }).notNull().default('OUTROS'),
  aiProvider: varchar('ai_provider', { length: 40 }).notNull().default('mock'),
  shareToken: varchar('share_token', { length: 64 }).unique(),
  isPublic: boolean('is_public').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const demands = pgTable('demands', {
  id: uuid('id').defaultRandom().primaryKey(),
  triageId: uuid('triage_id')
    .notNull()
    .references(() => triages.id, { onDelete: 'cascade' }),
  titulo: varchar('titulo', { length: 120 }).notNull(),
  descricaoOriginal: text('descricao_original').notNull(),
  categoria: varchar('categoria', { length: 20 }).notNull(),
  urgencia: varchar('urgencia', { length: 20 }).notNull(),
  esforco: varchar('esforco', { length: 5 }).notNull(),
  proximoPasso: text('proximo_passo').notNull(),
  justificativa: text('justificativa').notNull(),
  detalhes: text('detalhes'),
  dueDate: timestamp('due_date', { withTimezone: true }),
  concluida: boolean('concluida').notNull().default(false),
  ordem: integer('ordem').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type TriageRow = typeof triages.$inferSelect;
export type NewTriageRow = typeof triages.$inferInsert;
export type DemandRow = typeof demands.$inferSelect;
export type NewDemandRow = typeof demands.$inferInsert;
