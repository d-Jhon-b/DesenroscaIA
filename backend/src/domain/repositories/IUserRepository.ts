import type { User } from '../entities/User';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByFirebaseUid(firebaseUid: string): Promise<User | null>;
  listUsersWithEmailNotificationsEnabled(): Promise<User[]>;
  create(user: User): Promise<User>;
  update(user: User): Promise<User>;
}
