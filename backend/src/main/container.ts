import { GetProfileUseCase } from '../application/use-cases/auth/GetProfileUseCase';
import { LoginUserUseCase } from '../application/use-cases/auth/LoginUserUseCase';
import { RegisterUserUseCase } from '../application/use-cases/auth/RegisterUserUseCase';
import { DrizzleTriageRepository } from '../infrastructure/database/repositories/DrizzleTriageRepository';
import { DrizzleUserRepository } from '../infrastructure/database/repositories/DrizzleUserRepository';
import { BcryptPasswordHasher } from '../infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '../infrastructure/security/JwtTokenService';
import { AuthController } from '../presentation/controllers/AuthController';
import { createAuthMiddleware } from '../presentation/middlewares/authMiddleware';

export function createContainer() {
  // Infrastructure
  const userRepository = new DrizzleUserRepository();
  const triageRepository = new DrizzleTriageRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService();

  // Application Use Cases — Auth
  const registerUserUseCase = new RegisterUserUseCase(
    userRepository,
    passwordHasher,
    tokenService
  );
  const loginUserUseCase = new LoginUserUseCase(
    userRepository,
    passwordHasher,
    tokenService
  );
  const getProfileUseCase = new GetProfileUseCase(userRepository);

  // Presentation — MVC Controllers & Middlewares
  const authMiddleware = createAuthMiddleware(tokenService);
  const authController = new AuthController(
    registerUserUseCase,
    loginUserUseCase,
    getProfileUseCase
  );

  return {
    repositories: {
      userRepository,
      triageRepository,
    },
    middlewares: {
      authMiddleware,
    },
    controllers: {
      authController,
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
