import { randomUUID } from 'node:crypto';
import { User } from '../../../domain/entities/User';
import {
  ConflictDomainError,
  ValidationDomainError,
} from '../../../domain/errors/DomainError';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { Email } from '../../../domain/value-objects/Email';
import type { IPasswordHasher } from '../../ports/IPasswordHasher';
import type { ITokenService } from '../../ports/ITokenService';

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthOutput {
  user: User;
  token: string;
}

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  public async execute(input: RegisterUserInput): Promise<AuthOutput> {
    if (input.password.length < 6) {
      throw new ValidationDomainError('A senha deve ter pelo menos 6 caracteres.');
    }

    const email = Email.create(input.email).toString();
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictDomainError('Já existe uma conta cadastrada com este e-mail.');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = User.create({
      id: randomUUID(),
      name: input.name,
      email,
      passwordHash,
    });

    const created = await this.userRepository.create(user);
    const token = this.tokenService.sign({
      sub: created.id,
      email: created.email,
    });

    return { user: created, token };
  }
}
