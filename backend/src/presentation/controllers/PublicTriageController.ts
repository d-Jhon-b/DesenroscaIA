import type { NextFunction, Request, Response } from 'express';
import type { GetPublicTriageUseCase } from '../../application/use-cases/triage/GetPublicTriageUseCase';
import { TriagePresenter } from '../presenters/TriagePresenter';

export class PublicTriageController {
  constructor(private readonly getPublicTriageUseCase: GetPublicTriageUseCase) {}

  public getByShareToken = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const triage = await this.getPublicTriageUseCase.execute(
        String(req.params.shareToken)
      );
      res.status(200).json({ triage: TriagePresenter.toPublicHTTP(triage) });
    } catch (error) {
      next(error);
    }
  };
}
