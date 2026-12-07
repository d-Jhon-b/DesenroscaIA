import { UnauthorizedDomainError } from '../../../domain/errors/DomainError';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { Email } from '../../../domain/value-objects/Email';
import type { IPasswordHasher } from '../../ports/IPasswordHasher';
import type { ITokenService } from '../../ports/ITokenService';
import type { AuthOutput } from './RegisterUserUseCase';

export interface LoginUserInput {
  email: string;
  password: string;
}

export class LoginUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  public async execute(input: LoginUserInput): Promise<AuthOutput> {
    const email = Email.create(input.email).toString();
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedDomainError('E-mail ou senha inválidos.');
    }

    if (!user.passwordHash) {
      throw new UnauthorizedDomainError(
        'Esta conta foi criada com o Google. Clique em "Continuar com Google" para entrar.'
      );
    }

    const passwordValid = await this.passwordHasher.compare(
      input.password,
      user.passwordHash
    );

    if (!passwordValid) {
      throw new UnauthorizedDomainError('E-mail ou senha inválidos.');
    }

    const token = this.tokenService.sign({
      sub: user.id,
      email: user.email,
    });

    return { user, token };
  }
}
