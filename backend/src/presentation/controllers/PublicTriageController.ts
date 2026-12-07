import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { GetPublicTriageUseCase } from '../../application/use-cases/triage/GetPublicTriageUseCase';
import { TriagePresenter } from '../presenters/TriagePresenter';

const shareTokenSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{8,128}$/, 'Token de compartilhamento inválido.');

export class PublicTriageController {
  constructor(private readonly getPublicTriageUseCase: GetPublicTriageUseCase) {}

  public getByShareToken = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const shareToken = shareTokenSchema.parse(String(req.params.shareToken));
      const triage = await this.getPublicTriageUseCase.execute(shareToken);
      res.status(200).json({ triage: TriagePresenter.toPublicHTTP(triage) });
    } catch (error) {
      next(error);
    }
  };
}
