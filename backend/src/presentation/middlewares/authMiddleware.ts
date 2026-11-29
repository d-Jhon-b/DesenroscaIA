import type { NextFunction, Request, Response } from 'express';
import type { ITokenService } from '../../application/ports/ITokenService';
import { UnauthorizedDomainError } from '../../domain/errors/DomainError';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export function createAuthMiddleware(tokenService: ITokenService) {
  return function authMiddleware(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedDomainError('Token de autenticação não fornecido.'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedDomainError('Token de autenticação vazio.'));
      return;
    }

    try {
      const payload = tokenService.verify(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
