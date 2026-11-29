import { eq } from 'drizzle-orm';
import { User } from '../../../domain/entities/User';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { getDb } from '../index';
import { users, type UserRow } from '../schema';

function toDomain(row: UserRow): User {
  return User.create({
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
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

  public async create(user: User): Promise<User> {
    const db = getDb();
    const [inserted] = await db
      .insert(users)
      .values({
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        createdAt: user.createdAt,
      })
      .returning();

    return toDomain(inserted);
  }
}
