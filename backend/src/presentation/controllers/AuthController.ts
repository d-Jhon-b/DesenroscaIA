import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { GetProfileUseCase } from '../../application/use-cases/auth/GetProfileUseCase';
import type { LoginUserUseCase } from '../../application/use-cases/auth/LoginUserUseCase';
import type { LoginWithGoogleUseCase } from '../../application/use-cases/auth/LoginWithGoogleUseCase';
import type { RegisterUserUseCase } from '../../application/use-cases/auth/RegisterUserUseCase';
import type { UpdateUserPreferencesUseCase } from '../../application/use-cases/auth/UpdateUserPreferencesUseCase';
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

const googleLoginSchema = z.object({
  idToken: z.string().trim().min(20, 'Token de autenticação Google inválido.'),
});

const updatePreferencesSchema = z.object({
  emailNotificationsEnabled: z.boolean().optional(),
  name: z.string().trim().min(2).max(120).optional(),
});

export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly getProfileUseCase: GetProfileUseCase,
    private readonly loginWithGoogleUseCase: LoginWithGoogleUseCase,
    private readonly updateUserPreferencesUseCase: UpdateUserPreferencesUseCase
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

  public loginWithGoogle = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = googleLoginSchema.parse(req.body);
      const result = await this.loginWithGoogleUseCase.execute(payload);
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

  public updatePreferences = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedDomainError('Usuário não autenticado.');
      }
      const payload = updatePreferencesSchema.parse(req.body);
      const user = await this.updateUserPreferencesUseCase.execute({
        userId: req.user.id,
        ...payload,
      });
      res.status(200).json({
        user: UserPresenter.toHTTP(user),
      });
    } catch (error) {
      next(error);
    }
  };
}
