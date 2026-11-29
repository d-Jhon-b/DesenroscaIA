import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { GetProfileUseCase } from '../../application/use-cases/auth/GetProfileUseCase';
import type { LoginUserUseCase } from '../../application/use-cases/auth/LoginUserUseCase';
import type { RegisterUserUseCase } from '../../application/use-cases/auth/RegisterUserUseCase';
import { UnauthorizedDomainError } from '../../domain/errors/DomainError';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { UserPresenter } from '../presenters/UserPresenter';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome (mín. 2 caracteres).').max(120),
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly getProfileUseCase: GetProfileUseCase
  ) {}

  public register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await this.registerUserUseCase.execute(payload);
      res.status(201).json({
        user: UserPresenter.toHTTP(result.user),
        token: result.token,
      });
    } catch (error) {
      next(error);
    }
  };

  public login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await this.loginUserUseCase.execute(payload);
      res.status(200).json({
        user: UserPresenter.toHTTP(result.user),
        token: result.token,
      });
    } catch (error) {
      next(error);
    }
  };

  public me = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedDomainError('Usuário não autenticado.');
      }
      const user = await this.getProfileUseCase.execute(req.user.id);
      res.status(200).json({
        user: UserPresenter.toHTTP(user),
      });
    } catch (error) {
      next(error);
    }
  };
}
