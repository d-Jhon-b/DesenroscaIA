import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import {
  ConflictDomainError,
  DomainError,
  ForbiddenDomainError,
  NotFoundDomainError,
  UnauthorizedDomainError,
  ValidationDomainError,
} from '../../domain/errors/DomainError';

export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 400,
    public readonly code: string = 'APP_ERROR'
  ) {
    super(message);
    this.name = 'AppError';
  }
}

function mapDomainErrorStatus(err: DomainError): number {
  if (err instanceof ValidationDomainError) return 422;
  if (err instanceof UnauthorizedDomainError) return 401;
  if (err instanceof ForbiddenDomainError) return 403;
  if (err instanceof NotFoundDomainError) return 404;
  if (err instanceof ConflictDomainError) return 409;
  return 400;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof DomainError) {
    res.status(mapDomainErrorStatus(err)).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos na requisição.',
        details: err.flatten().fieldErrors,
      },
    });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno inesperado no servidor.',
    },
  });
}
