import { describe, expect, it } from 'vitest';
import type {
  IFirebaseTokenVerifier,
  VerifiedFirebaseUser,
} from '../../src/application/ports/IFirebaseTokenVerifier';
import type { IPasswordHasher } from '../../src/application/ports/IPasswordHasher';
import type { ITokenService, TokenPayload } from '../../src/application/ports/ITokenService';
import { GetProfileUseCase } from '../../src/application/use-cases/auth/GetProfileUseCase';
import { LoginUserUseCase } from '../../src/application/use-cases/auth/LoginUserUseCase';
import { LoginWithGoogleUseCase } from '../../src/application/use-cases/auth/LoginWithGoogleUseCase';
import { RegisterUserUseCase } from '../../src/application/use-cases/auth/RegisterUserUseCase';
import { UpdateUserPreferencesUseCase } from '../../src/application/use-cases/auth/UpdateUserPreferencesUseCase';
import type { User } from '../../src/domain/entities/User';
import {
  ConflictDomainError,
  NotFoundDomainError,
  UnauthorizedDomainError,
  ValidationDomainError,
} from '../../src/domain/errors/DomainError';
import type { IUserRepository } from '../../src/domain/repositories/IUserRepository';

class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, User>();

  public async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return user;
    }
    return null;
  }

  public async findByFirebaseUid(firebaseUid: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.firebaseUid === firebaseUid) return user;
    }
    return null;
  }

  public async listUsersWithEmailNotificationsEnabled(): Promise<User[]> {
    return [...this.users.values()].filter((u) => u.emailNotificationsEnabled);
  }

  public async create(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  public async update(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }
}

class FakePasswordHasher implements IPasswordHasher {
  public async hash(plainText: string): Promise<string> {
    return `hashed:${plainText}`;
  }

  public async compare(plainText: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plainText}`;
  }
}

class FakeTokenService implements ITokenService {
  public sign(payload: TokenPayload): string {
    return `token:${payload.sub}:${payload.email}`;
  }

  public verify(token: string): TokenPayload {
    const [, sub, email] = token.split(':');
    return { sub, email };
  }
}

class FakeFirebaseTokenVerifier implements IFirebaseTokenVerifier {
  constructor(private readonly result: VerifiedFirebaseUser) {}

  public async verifyIdToken(): Promise<VerifiedFirebaseUser> {
    return this.result;
  }
}

describe('Auth Application Use Cases', () => {
  it('registers a new user, hashes password, and issues JWT token', async () => {
    const userRepo = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokenService = new FakeTokenService();
    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, tokenService);

    const output = await registerUseCase.execute({
      name: 'Jhon Dev',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    expect(output.user.email).toBe('jhon@example.com');
    expect(output.user.passwordHash).toBe('hashed:secret-password');
    expect(output.user.authProvider).toBe('local');
    expect(output.token).toContain(output.user.id);
  });

  it('rejects duplicate email registration with ConflictDomainError', async () => {
    const userRepo = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokenService = new FakeTokenService();
    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, tokenService);

    await registerUseCase.execute({
      name: 'Jhon',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    await expect(
      registerUseCase.execute({
        name: 'Jhon 2',
        email: 'JHON@example.com',
        password: 'another-password',
      })
    ).rejects.toThrow(ConflictDomainError);
  });

  it('rejects short password with ValidationDomainError', async () => {
    const registerUseCase = new RegisterUserUseCase(
      new InMemoryUserRepository(),
      new FakePasswordHasher(),
      new FakeTokenService()
    );

    await expect(
      registerUseCase.execute({
        name: 'Jhon',
        email: 'jhon@example.com',
        password: '123',
      })
    ).rejects.toThrow(ValidationDomainError);
  });

  it('authenticates existing user and rejects wrong password', async () => {
    const userRepo = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokenService = new FakeTokenService();
    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, tokenService);
    const loginUseCase = new LoginUserUseCase(userRepo, hasher, tokenService);

    await registerUseCase.execute({
      name: 'Jhon',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    const loginResult = await loginUseCase.execute({
      email: 'jhon@example.com',
      password: 'secret-password',
    });
    expect(loginResult.user.email).toBe('jhon@example.com');
    expect(loginResult.token).toBeTruthy();

    await expect(
      loginUseCase.execute({
        email: 'jhon@example.com',
        password: 'wrong-password',
      })
    ).rejects.toThrow(UnauthorizedDomainError);
  });

  it('returns user profile or throws NotFoundDomainError when missing', async () => {
    const userRepo = new InMemoryUserRepository();
    const registerUseCase = new RegisterUserUseCase(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService()
    );
    const getProfileUseCase = new GetProfileUseCase(userRepo);

    const { user } = await registerUseCase.execute({
      name: 'Jhon',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    const found = await getProfileUseCase.execute(user.id);
    expect(found.id).toBe(user.id);

    await expect(getProfileUseCase.execute('non-existent')).rejects.toThrow(
      NotFoundDomainError
    );
  });

  it('creates a new Google user via Firebase ID Token and blocks password login for Google-only accounts', async () => {
    const userRepo = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokenService = new FakeTokenService();
    const verifier = new FakeFirebaseTokenVerifier({
      uid: 'firebase-uid-123',
      email: 'google.user@gmail.com',
      emailVerified: true,
      name: 'Ana Google',
      avatarUrl: 'https://lh3.googleusercontent.com/avatar.png',
    });

    const googleLogin = new LoginWithGoogleUseCase(
      userRepo,
      verifier,
      tokenService
    );
    const passwordLogin = new LoginUserUseCase(userRepo, hasher, tokenService);

    const result = await googleLogin.execute({ idToken: 'fake-firebase-id-token-123456' });
    expect(result.user.authProvider).toBe('google');
    expect(result.user.passwordHash).toBeNull();
    expect(result.user.emailVerified).toBe(true);
    expect(result.user.emailNotificationsEnabled).toBe(true);
    expect(result.user.avatarUrl).toBe('https://lh3.googleusercontent.com/avatar.png');

    await expect(
      passwordLogin.execute({
        email: 'google.user@gmail.com',
        password: 'any-password',
      })
    ).rejects.toThrow('Continuar com Google');
  });

  it('links Google account automatically to an existing email/password user preserving account ID', async () => {
    const userRepo = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokenService = new FakeTokenService();
    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, tokenService);
    const verifier = new FakeFirebaseTokenVerifier({
      uid: 'firebase-uid-linked',
      email: 'jhon@example.com',
      emailVerified: true,
      name: 'Jhon Google',
      avatarUrl: 'https://lh3.googleusercontent.com/jhon.png',
    });
    const googleLogin = new LoginWithGoogleUseCase(
      userRepo,
      verifier,
      tokenService
    );

    const registered = await registerUseCase.execute({
      name: 'Jhon Local',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    const linked = await googleLogin.execute({ idToken: 'fake-firebase-id-token-123456' });
    expect(linked.user.id).toBe(registered.user.id);
    expect(linked.user.authProvider).toBe('hybrid');
    expect(linked.user.firebaseUid).toBe('firebase-uid-linked');
    expect(linked.user.emailVerified).toBe(true);
    expect(linked.user.avatarUrl).toBe('https://lh3.googleusercontent.com/jhon.png');
  });

  it('rejects Google sign-in when email is not verified', async () => {
    const verifier = new FakeFirebaseTokenVerifier({
      uid: 'firebase-uid-unverified',
      email: 'unverified@example.com',
      emailVerified: false,
      name: 'Unverified',
      avatarUrl: null,
    });
    const googleLogin = new LoginWithGoogleUseCase(
      new InMemoryUserRepository(),
      verifier,
      new FakeTokenService()
    );

    await expect(
      googleLogin.execute({ idToken: 'fake-firebase-id-token-123456' })
    ).rejects.toThrow(UnauthorizedDomainError);
  });

  it('updates user email notification preferences', async () => {
    const userRepo = new InMemoryUserRepository();
    const registerUseCase = new RegisterUserUseCase(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService()
    );
    const updatePrefs = new UpdateUserPreferencesUseCase(userRepo);

    const { user } = await registerUseCase.execute({
      name: 'Jhon',
      email: 'jhon@example.com',
      password: 'secret-password',
    });

    expect(user.emailNotificationsEnabled).toBe(true);

    const updated = await updatePrefs.execute({
      userId: user.id,
      emailNotificationsEnabled: false,
    });
    expect(updated.emailNotificationsEnabled).toBe(false);
  });
});
