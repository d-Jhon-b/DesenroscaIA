import { eq } from 'drizzle-orm';
import { User, type AuthProviderType } from '../../../domain/entities/User';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { getDb } from '../index';
import { users, type UserRow } from '../schema';

function normalizeAuthProvider(raw: string): AuthProviderType {
  if (raw === 'google' || raw === 'hybrid' || raw === 'local') {
    return raw;
  }
  return 'local';
}

function toDomain(row: UserRow): User {
  return User.create({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    authProvider: normalizeAuthProvider(row.authProvider),
    firebaseUid: row.firebaseUid,
    avatarUrl: row.avatarUrl,
    emailVerified: row.emailVerified,
    emailNotificationsEnabled: row.emailNotificationsEnabled,
    createdAt: row.createdAt,
  });
}

export class DrizzleUserRepository implements IUserRepository {
  public async findById(id: string): Promise<User | null> {
    const db = getDb();
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  public async findByFirebaseUid(firebaseUid: string): Promise<User | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.firebaseUid, firebaseUid))
      .limit(1);
    return rows[0] ? toDomain(rows[0]) : null;
  }

  public async listUsersWithEmailNotificationsEnabled(): Promise<User[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.emailNotificationsEnabled, true));
    return rows.map(toDomain);
  }

  public async create(user: User): Promise<User> {
    const db = getDb();
    const [inserted] = await db
      .insert(users)
      .values({
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        authProvider: user.authProvider,
        firebaseUid: user.firebaseUid,
        avatarUrl: user.avatarUrl,
        emailVerified: user.emailVerified,
        emailNotificationsEnabled: user.emailNotificationsEnabled,
        createdAt: user.createdAt,
      })
      .returning();

    return toDomain(inserted);
  }

  public async update(user: User): Promise<User> {
    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({
        name: user.name,
        passwordHash: user.passwordHash,
        authProvider: user.authProvider,
        firebaseUid: user.firebaseUid,
        avatarUrl: user.avatarUrl,
        emailVerified: user.emailVerified,
        emailNotificationsEnabled: user.emailNotificationsEnabled,
      })
      .where(eq(users.id, user.id))
      .returning();

    return toDomain(updated);
  }
}
