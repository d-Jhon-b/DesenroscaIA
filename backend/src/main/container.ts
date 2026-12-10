import { GetProfileUseCase } from '../application/use-cases/auth/GetProfileUseCase';
import { LoginUserUseCase } from '../application/use-cases/auth/LoginUserUseCase';
import { LoginWithGoogleUseCase } from '../application/use-cases/auth/LoginWithGoogleUseCase';
import { RegisterUserUseCase } from '../application/use-cases/auth/RegisterUserUseCase';
import { UpdateUserPreferencesUseCase } from '../application/use-cases/auth/UpdateUserPreferencesUseCase';
import { AddDemandUseCase } from '../application/use-cases/demand/AddDemandUseCase';
import { DeleteDemandUseCase } from '../application/use-cases/demand/DeleteDemandUseCase';
import { UpdateDemandUseCase } from '../application/use-cases/demand/UpdateDemandUseCase';
import { CreateTriageWithAiUseCase } from '../application/use-cases/triage/CreateTriageWithAiUseCase';
import { DeleteTriageUseCase } from '../application/use-cases/triage/DeleteTriageUseCase';
import { ExportTriageMarkdownUseCase } from '../application/use-cases/triage/ExportTriageMarkdownUseCase';
import { GetAiQuotaUseCase } from '../application/use-cases/triage/GetAiQuotaUseCase';
import { GetDashboardOverviewUseCase } from '../application/use-cases/triage/GetDashboardOverviewUseCase';
import { GetPublicTriageUseCase } from '../application/use-cases/triage/GetPublicTriageUseCase';
import { GetTriageByIdUseCase } from '../application/use-cases/triage/GetTriageByIdUseCase';
import { ListUserTriagesUseCase } from '../application/use-cases/triage/ListUserTriagesUseCase';
import { SendDeadlineAlertsUseCase } from '../application/use-cases/triage/SendDeadlineAlertsUseCase';
import { ToggleShareTriageUseCase } from '../application/use-cases/triage/ToggleShareTriageUseCase';
import { FallbackAiProvider } from '../infrastructure/ai/FallbackAiProvider';
import { GeminiAiProvider } from '../infrastructure/ai/GeminiAiProvider';
import { GroqAiProvider } from '../infrastructure/ai/GroqAiProvider';
import { MockAiProvider } from '../infrastructure/ai/MockAiProvider';
import { ProviderCircuitBreaker } from '../infrastructure/ai/ProviderCircuitBreaker';
import { env } from '../infrastructure/config/env';
import { DrizzleTriageRepository } from '../infrastructure/database/repositories/DrizzleTriageRepository';
import { DrizzleUserRepository } from '../infrastructure/database/repositories/DrizzleUserRepository';
import { BrevoEmailService } from '../infrastructure/email/BrevoEmailService';
import { BcryptPasswordHasher } from '../infrastructure/security/BcryptPasswordHasher';
import { FirebaseTokenVerifier } from '../infrastructure/security/FirebaseTokenVerifier';
import { JwtTokenService } from '../infrastructure/security/JwtTokenService';
import { AuthController } from '../presentation/controllers/AuthController';
import { DemandController } from '../presentation/controllers/DemandController';
import { PublicTriageController } from '../presentation/controllers/PublicTriageController';
import { TriageController } from '../presentation/controllers/TriageController';
import { createAuthMiddleware } from '../presentation/middlewares/authMiddleware';

export function createContainer() {
  const userRepository = new DrizzleUserRepository();
  const triageRepository = new DrizzleTriageRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService();
  const firebaseTokenVerifier = new FirebaseTokenVerifier();

  const emailService = new BrevoEmailService();

  const geminiFastProvider = new GeminiAiProvider(
    env.GEMINI_FAST_MODEL,
    'gemini-fast'
  );
  const geminiProvider = new GeminiAiProvider(env.GEMINI_MODEL, 'gemini');
  const aiProvider = new FallbackAiProvider(
    geminiProvider,
    new GroqAiProvider(),
    new MockAiProvider(),
    new ProviderCircuitBreaker(),
    env.AI_PRIMARY_PROVIDER,
    geminiFastProvider
  );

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
  const loginWithGoogleUseCase = new LoginWithGoogleUseCase(
    userRepository,
    firebaseTokenVerifier,
    tokenService
  );
  const getProfileUseCase = new GetProfileUseCase(userRepository);
  const updateUserPreferencesUseCase = new UpdateUserPreferencesUseCase(
    userRepository
  );

  const createTriageWithAiUseCase = new CreateTriageWithAiUseCase(
    triageRepository,
    aiProvider,
    {
      dailyAiLimit: env.AI_DAILY_LIMIT_PER_USER,
      userRepository,
      emailService,
      appUrl: env.APP_PUBLIC_URL,
    }
  );
  const listUserTriagesUseCase = new ListUserTriagesUseCase(triageRepository);
  const getTriageByIdUseCase = new GetTriageByIdUseCase(triageRepository);
  const deleteTriageUseCase = new DeleteTriageUseCase(triageRepository);
  const toggleShareTriageUseCase = new ToggleShareTriageUseCase(triageRepository);
  const getPublicTriageUseCase = new GetPublicTriageUseCase(triageRepository);
  const exportTriageMarkdownUseCase = new ExportTriageMarkdownUseCase(
    triageRepository
  );
  const getDashboardOverviewUseCase = new GetDashboardOverviewUseCase(
    triageRepository
  );
  const getAiQuotaUseCase = new GetAiQuotaUseCase(
    triageRepository,
    env.AI_DAILY_LIMIT_PER_USER
  );
  const sendDeadlineAlertsUseCase = new SendDeadlineAlertsUseCase(
    userRepository,
    triageRepository,
    emailService,
    env.APP_PUBLIC_URL
  );

  const addDemandUseCase = new AddDemandUseCase(triageRepository);
  const updateDemandUseCase = new UpdateDemandUseCase(triageRepository);
  const deleteDemandUseCase = new DeleteDemandUseCase(triageRepository);

  const authMiddleware = createAuthMiddleware(tokenService);
  const authController = new AuthController(
    registerUserUseCase,
    loginUserUseCase,
    getProfileUseCase,
    loginWithGoogleUseCase,
    updateUserPreferencesUseCase
  );
  const triageController = new TriageController(
    createTriageWithAiUseCase,
    listUserTriagesUseCase,
    getTriageByIdUseCase,
    deleteTriageUseCase,
    toggleShareTriageUseCase,
    exportTriageMarkdownUseCase,
    getDashboardOverviewUseCase,
    getAiQuotaUseCase,
    sendDeadlineAlertsUseCase
  );
  const demandController = new DemandController(
    addDemandUseCase,
    updateDemandUseCase,
    deleteDemandUseCase
  );
  const publicTriageController = new PublicTriageController(getPublicTriageUseCase);

  return {
    repositories: {
      userRepository,
      triageRepository,
    },
    middlewares: {
      authMiddleware,
    },
    useCases: {
      sendDeadlineAlertsUseCase,
    },
    controllers: {
      authController,
      triageController,
      demandController,
      publicTriageController,
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
