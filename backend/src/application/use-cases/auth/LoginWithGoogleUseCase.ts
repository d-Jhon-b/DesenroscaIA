import { randomUUID } from 'node:crypto';
import { User } from '../../../domain/entities/User';
import { UnauthorizedDomainError } from '../../../domain/errors/DomainError';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import type { IFirebaseTokenVerifier } from '../../ports/IFirebaseTokenVerifier';
import type { ITokenService } from '../../ports/ITokenService';
import type { AuthOutput } from './RegisterUserUseCase';

export interface LoginWithGoogleInput {
  idToken: string;
}

export class LoginWithGoogleUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly firebaseTokenVerifier: IFirebaseTokenVerifier,
    private readonly tokenService: ITokenService
  ) {}

  public async execute(input: LoginWithGoogleInput): Promise<AuthOutput> {
    const verified = await this.firebaseTokenVerifier.verifyIdToken(
      input.idToken
    );

    if (!verified.emailVerified) {
      throw new UnauthorizedDomainError(
        'Sua conta Google precisa estar com o e-mail verificado para entrar.'
      );
    }

    let user = await this.userRepository.findByFirebaseUid(verified.uid);

    if (!user) {
      const existingByEmail = await this.userRepository.findByEmail(
        verified.email
      );

      if (existingByEmail) {
        const linked = existingByEmail.linkGoogleAccount({
          firebaseUid: verified.uid,
          avatarUrl: verified.avatarUrl,
          name: verified.name,
        });
        user = await this.userRepository.update(linked);
      } else {
        const fallbackName =
          verified.name && verified.name.trim().length >= 2
            ? verified.name.trim().slice(0, 120)
            : verified.email.split('@')[0].slice(0, 120);

        const created = User.create({
          id: randomUUID(),
          name: fallbackName.length >= 2 ? fallbackName : 'Usuário Google',
          email: verified.email,
          passwordHash: null,
          authProvider: 'google',
          firebaseUid: verified.uid,
          avatarUrl: verified.avatarUrl,
          emailVerified: true,
          emailNotificationsEnabled: true,
        });
        user = await this.userRepository.create(created);
      }
    } else if (
      verified.avatarUrl &&
      verified.avatarUrl !== user.avatarUrl
    ) {
      const refreshed = user.linkGoogleAccount({
        firebaseUid: verified.uid,
        avatarUrl: verified.avatarUrl,
        name: verified.name,
      });
      user = await this.userRepository.update(refreshed);
    }

    const token = this.tokenService.sign({
      sub: user.id,
      email: user.email,
    });

    return { user, token };
  }
}
