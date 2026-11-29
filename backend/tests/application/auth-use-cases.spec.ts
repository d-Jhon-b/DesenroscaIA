import { describe, expect, it } from 'vitest';
import type { IPasswordHasher } from '../../src/application/ports/IPasswordHasher';
import type { ITokenService, TokenPayload } from '../../src/application/ports/ITokenService';
import { GetProfileUseCase } from '../../src/application/use-cases/auth/GetProfileUseCase';
import { LoginUserUseCase } from '../../src/application/use-cases/auth/LoginUserUseCase';
import { RegisterUserUseCase } from '../../src/application/use-cases/auth/RegisterUserUseCase';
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

  public async create(user: User): Promise<User> {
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
});
