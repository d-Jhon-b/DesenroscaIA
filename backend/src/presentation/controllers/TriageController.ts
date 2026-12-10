import type { NextFunction, Response } from 'express';
import { z } from 'zod';
import type { CreateTriageWithAiUseCase } from '../../application/use-cases/triage/CreateTriageWithAiUseCase';
import type { DeleteTriageUseCase } from '../../application/use-cases/triage/DeleteTriageUseCase';
import type { ExportTriageMarkdownUseCase } from '../../application/use-cases/triage/ExportTriageMarkdownUseCase';
import type { GetAiQuotaUseCase } from '../../application/use-cases/triage/GetAiQuotaUseCase';
import type { GetDashboardOverviewUseCase } from '../../application/use-cases/triage/GetDashboardOverviewUseCase';
import type { GetTriageByIdUseCase } from '../../application/use-cases/triage/GetTriageByIdUseCase';
import type { ListUserTriagesUseCase } from '../../application/use-cases/triage/ListUserTriagesUseCase';
import type { SendDeadlineAlertsUseCase } from '../../application/use-cases/triage/SendDeadlineAlertsUseCase';
import type { ToggleShareTriageUseCase } from '../../application/use-cases/triage/ToggleShareTriageUseCase';
import { UnauthorizedDomainError } from '../../domain/errors/DomainError';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { TriagePresenter } from '../presenters/TriagePresenter';

const createTriageSchema = z.object({
  title: z.string().trim().max(160).optional(),
  rawInput: z
    .string()
    .trim()
    .min(10, 'Informe pelo menos 10 caracteres para realizar a triagem.')
    .max(15000, 'O texto excede o limite de 15.000 caracteres.'),
  caveats: z
    .string()
    .trim()
    .max(2000, 'As ressalvas excedem o limite de 2.000 caracteres.')
    .optional(),
  contextType: z
    .enum(['AUTO', 'TRABALHO', 'DIA A DIA', 'SERVIÇO', 'EVENTO', 'OUTROS'])
    .optional()
    .default('AUTO'),
  mode: z
    .enum(['auto', 'gemini-fast', 'gemini', 'groq', 'demo'])
    .optional()
    .default('auto'),
});

const uuidParamSchema = z
  .string()
  .uuid('Identificador de triagem inválido.');

const toggleShareSchema = z.object({
  isPublic: z.boolean(),
});

export class TriageController {
  constructor(
    private readonly createTriageWithAiUseCase: CreateTriageWithAiUseCase,
    private readonly listUserTriagesUseCase: ListUserTriagesUseCase,
    private readonly getTriageByIdUseCase: GetTriageByIdUseCase,
    private readonly deleteTriageUseCase: DeleteTriageUseCase,
    private readonly toggleShareTriageUseCase: ToggleShareTriageUseCase,
    private readonly exportTriageMarkdownUseCase: ExportTriageMarkdownUseCase,
    private readonly getDashboardOverviewUseCase: GetDashboardOverviewUseCase,
    private readonly getAiQuotaUseCase: GetAiQuotaUseCase,
    private readonly sendDeadlineAlertsUseCase: SendDeadlineAlertsUseCase
  ) {}

  private requireUserId(req: AuthenticatedRequest): string {
    if (!req.user) {
      throw new UnauthorizedDomainError('Usuário não autenticado.');
    }
    return req.user.id;
  }

  public create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const payload = createTriageSchema.parse(req.body);
      const triage = await this.createTriageWithAiUseCase.execute({
        userId,
        title: payload.title,
        rawInput: payload.rawInput,
        caveats: payload.caveats,
        contextType: payload.contextType,
        mode: payload.mode,
      });
      res.status(201).json({ triage: TriagePresenter.toHTTP(triage) });
    } catch (error) {
      next(error);
    }
  };

  public list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const summaries = await this.listUserTriagesUseCase.execute(userId);
      res.status(200).json({
        triages: summaries.map((item) => TriagePresenter.toSummaryHTTP(item)),
      });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      const triage = await this.getTriageByIdUseCase.execute(triageId, userId);
      res.status(200).json({ triage: TriagePresenter.toHTTP(triage) });
    } catch (error) {
      next(error);
    }
  };

  public delete = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      await this.deleteTriageUseCase.execute(triageId, userId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  public toggleShare = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      const payload = toggleShareSchema.parse(req.body);
      const triage = await this.toggleShareTriageUseCase.execute({
        triageId,
        userId,
        isPublic: payload.isPublic,
      });
      res.status(200).json({ triage: TriagePresenter.toHTTP(triage) });
    } catch (error) {
      next(error);
    }
  };

  public exportMarkdown = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      const result = await this.exportTriageMarkdownUseCase.execute(
        triageId,
        userId
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  public dashboard = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const [overview, aiQuota] = await Promise.all([
        this.getDashboardOverviewUseCase.execute(userId),
        this.getAiQuotaUseCase.execute(userId),
      ]);
      res.status(200).json(TriagePresenter.toDashboardHTTP(overview, aiQuota));
    } catch (error) {
      next(error);
    }
  };

  public getAiQuota = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const quota = await this.getAiQuotaUseCase.execute(userId);
      res.status(200).json({ quota });
    } catch (error) {
      next(error);
    }
  };

  public sendDeadlineSummary = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const result = await this.sendDeadlineAlertsUseCase.sendForUser(userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
