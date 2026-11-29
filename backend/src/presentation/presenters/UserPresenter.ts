import type { User } from '../../domain/entities/User';

export interface UserViewModel {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export class UserPresenter {
  public static toHTTP(user: User): UserViewModel {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
