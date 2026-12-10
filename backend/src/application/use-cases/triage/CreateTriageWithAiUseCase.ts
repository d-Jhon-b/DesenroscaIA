import { randomUUID } from 'node:crypto';
import { Demand } from '../../../domain/entities/Demand';
import { Triage } from '../../../domain/entities/Triage';
import {
  RateLimitDomainError,
  ValidationDomainError,
} from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { getSaoPauloDailyWindow } from '../../../domain/utils/dateRange';
import type { TriageContextInput } from '../../../domain/value-objects/TriageContext';
import type {
  AiTriageMode,
  IAiTriageProvider,
} from '../../ports/IAiTriageProvider';
import type { IEmailService } from '../../ports/IEmailService';

export interface CreateTriageWithAiInput {
  userId: string;
  title?: string;
  rawInput: string;
  caveats?: string;
  contextType?: TriageContextInput;
  mode?: AiTriageMode;
}

export interface CreateTriageWithAiOptions {
  dailyAiLimit?: number;
  userRepository?: IUserRepository;
  emailService?: IEmailService;
  appUrl?: string;
}

export class CreateTriageWithAiUseCase {
  private readonly dailyAiLimit: number;
  private readonly userRepository?: IUserRepository;
  private readonly emailService?: IEmailService;
  private readonly appUrl: string;

  constructor(
    private readonly triageRepository: ITriageRepository,
    private readonly aiProvider: IAiTriageProvider,
    options: CreateTriageWithAiOptions = {}
  ) {
    this.dailyAiLimit = options.dailyAiLimit ?? 3;
    this.userRepository = options.userRepository;
    this.emailService = options.emailService;
    this.appUrl = options.appUrl ?? 'https://desenroscaia.vercel.app';
  }

  public async execute(input: CreateTriageWithAiInput): Promise<Triage> {
    const rawInput = input.rawInput.trim();
    if (rawInput.length < 10 || rawInput.length > 15000) {
      throw new ValidationDomainError(
        'O texto da triagem deve ter entre 10 e 15.000 caracteres.'
      );
    }

    const caveats = input.caveats?.trim() || null;
    if (caveats && caveats.length > 2000) {
      throw new ValidationDomainError(
        'As ressalvas devem ter no máximo 2.000 caracteres.'
      );
    }

    const mode = input.mode ?? 'auto';
    if (mode !== 'demo') {
      const { startOfDay } = getSaoPauloDailyWindow();
      const usedToday = await this.triageRepository.countDailyAiTriagesByUser(
        input.userId,
        startOfDay
      );
      if (usedToday >= this.dailyAiLimit) {
        throw new RateLimitDomainError(
          `Você atingiu o limite diário de ${this.dailyAiLimit} triagens com IA hoje. Continue usando o Modo Demo gratuitamente ou tente novamente amanhã.`,
          'DAILY_AI_QUOTA_EXCEEDED'
        );
      }
    }

    const aiResult = await this.aiProvider.triage(rawInput, {
      mode,
      caveats,
      contextType: input.contextType ?? 'AUTO',
    });

    const triageId = randomUUID();
    const resolvedTitle =
      input.title?.trim() ||
      aiResult.demandas[0]?.titulo ||
      `Triagem ${new Date().toLocaleDateString('pt-BR')}`;

    const demands = aiResult.demandas.map((item, index) =>
      Demand.create({
        id: randomUUID(),
        triageId,
        titulo: item.titulo,
        descricaoOriginal: item.descricaoOriginal,
        categoria: item.categoria,
        urgencia: item.urgencia,
        esforco: item.esforco,
        proximoPasso: item.proximoPasso,
        justificativa: item.justificativa,
        detalhes: item.detalhes,
        dueDate: item.prazoEm,
        ordem: index,
      })
    );

    const triage = Triage.create({
      id: triageId,
      userId: input.userId,
      title: resolvedTitle.slice(0, 160),
      rawInput,
      caveats,
      contextType: aiResult.contextType,
      aiProvider: aiResult.provider,
      demands,
    });

    const saved = await this.triageRepository.create(triage);

    if (this.userRepository && this.emailService?.isConfigured()) {
      try {
        const user = await this.userRepository.findById(input.userId);
        if (user?.emailNotificationsEnabled) {
          await this.emailService.sendTriageSummaryEmail({
            toEmail: user.email,
            toName: user.name,
            triage: saved,
            appUrl: this.appUrl,
          });
        }
      } catch (emailError) {
        console.warn(
          '[CreateTriageWithAiUseCase] Falha não-bloqueante ao enviar e-mail de resumo via Brevo:',
          emailError
        );
      }
    }

    return saved;
  }
}
