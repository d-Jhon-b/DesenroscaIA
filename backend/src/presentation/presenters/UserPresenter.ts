import type { AuthProviderType, User } from '../../domain/entities/User';

export interface UserViewModel {
  id: string;
  name: string;
  email: string;
  authProvider: AuthProviderType;
  avatarUrl: string | null;
  emailVerified: boolean;
  emailNotificationsEnabled: boolean;
  hasGoogleLinked: boolean;
  createdAt: string;
}

export class UserPresenter {
  public static toHTTP(user: User): UserViewModel {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      authProvider: user.authProvider,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified,
      emailNotificationsEnabled: user.emailNotificationsEnabled,
      hasGoogleLinked: Boolean(user.firebaseUid),
      createdAt: user.createdAt.toISOString(),
    };
  }
}
