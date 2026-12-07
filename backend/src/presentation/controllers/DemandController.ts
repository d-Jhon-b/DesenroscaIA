import type { NextFunction, Response } from 'express';
import { z } from 'zod';
import type { AddDemandUseCase } from '../../application/use-cases/demand/AddDemandUseCase';
import type { DeleteDemandUseCase } from '../../application/use-cases/demand/DeleteDemandUseCase';
import type { UpdateDemandUseCase } from '../../application/use-cases/demand/UpdateDemandUseCase';
import { UnauthorizedDomainError } from '../../domain/errors/DomainError';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { TriagePresenter } from '../presenters/TriagePresenter';

const uuidParamSchema = z.string().uuid('Identificador inválido.');

const addDemandSchema = z.object({
  titulo: z.string().trim().min(1).max(120),
  descricaoOriginal: z.string().trim().max(2000).optional(),
  categoria: z.string().trim().min(1),
  urgencia: z.string().trim().min(1),
  esforco: z.string().trim().min(1),
  proximoPasso: z.string().trim().min(1).max(1000),
  justificativa: z.string().trim().max(1000).optional(),
  detalhes: z.string().trim().max(8000).nullable().optional(),
  dueDate: z.string().trim().max(40).nullable().optional(),
});

const updateDemandSchema = z.object({
  titulo: z.string().trim().min(1).max(120).optional(),
  descricaoOriginal: z.string().trim().max(2000).optional(),
  categoria: z.string().trim().min(1).optional(),
  urgencia: z.string().trim().min(1).optional(),
  esforco: z.string().trim().min(1).optional(),
  proximoPasso: z.string().trim().min(1).max(1000).optional(),
  justificativa: z.string().trim().max(1000).optional(),
  detalhes: z.string().trim().max(8000).nullable().optional(),
  dueDate: z.string().trim().max(40).nullable().optional(),
  concluida: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
});

export class DemandController {
  constructor(
    private readonly addDemandUseCase: AddDemandUseCase,
    private readonly updateDemandUseCase: UpdateDemandUseCase,
    private readonly deleteDemandUseCase: DeleteDemandUseCase
  ) {}

  private requireUserId(req: AuthenticatedRequest): string {
    if (!req.user) {
      throw new UnauthorizedDomainError('Usuário não autenticado.');
    }
    return req.user.id;
  }

  public add = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      const payload = addDemandSchema.parse(req.body);
      const demand = await this.addDemandUseCase.execute({
        triageId,
        userId,
        ...payload,
      });
      res.status(201).json({ demand: TriagePresenter.demandToHTTP(demand) });
    } catch (error) {
      next(error);
    }
  };

  public update = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const triageId = uuidParamSchema.parse(String(req.params.id));
      const demandId = uuidParamSchema.parse(String(req.params.demandId));
      const payload = updateDemandSchema.parse(req.body);
      const demand = await this.updateDemandUseCase.execute({
        triageId,
        demandId,
        userId,
        ...payload,
      });
      res.status(200).json({ demand: TriagePresenter.demandToHTTP(demand) });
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
      const demandId = uuidParamSchema.parse(String(req.params.demandId));
      await this.deleteDemandUseCase.execute(triageId, demandId, userId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
