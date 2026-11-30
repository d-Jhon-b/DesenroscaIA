import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedDomainError } from '../../domain/errors/DomainError';
import type {
  ITokenService,
  TokenPayload,
} from '../../application/ports/ITokenService';
import { env } from '../config/env';

export class JwtTokenService implements ITokenService {
  public sign(payload: TokenPayload): string {
    const options: SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
      algorithm: 'HS256',
    };
    return jwt.sign(payload, env.JWT_SECRET, options);
  }

  public verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET, {
        algorithms: ['HS256'],
      }) as jwt.JwtPayload;
      if (!decoded.sub || typeof decoded.email !== 'string') {
        throw new UnauthorizedDomainError('Token de autenticação inválido.');
      }
      return {
        sub: String(decoded.sub),
        email: decoded.email,
      };
    } catch {
      throw new UnauthorizedDomainError('Token de autenticação inválido ou expirado.');
    }
  }
}
