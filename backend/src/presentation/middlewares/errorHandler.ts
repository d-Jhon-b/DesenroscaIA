import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import {
  ConflictDomainError,
  DomainError,
  ForbiddenDomainError,
  NotFoundDomainError,
  RateLimitDomainError,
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
  if (err instanceof RateLimitDomainError) return 429;
  return 400;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof DomainError) {
    const status = mapDomainErrorStatus(err);
    console.warn(
      `[DomainError] ${req.method} ${req.originalUrl} -> ${status} (${err.code}): ${err.message}`
    );
    res.status(status).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof AppError) {
    console.warn(
      `[AppError] ${req.method} ${req.originalUrl} -> ${err.statusCode} (${err.code}): ${err.message}`
    );
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    console.warn(
      `[ZodValidationError] ${req.method} ${req.originalUrl} -> 422:`,
      err.flatten().fieldErrors
    );
    res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos na requisição.',
        details: err.flatten().fieldErrors,
      },
    });
    return;
  }

  const errorMessage = err instanceof Error ? err.message : String(err);
  const errorStack = err instanceof Error ? err.stack : undefined;
  console.error(
    `[Unhandled 500 Error] ${req.method} ${req.originalUrl} -> ${errorMessage}`,
    errorStack ?? err
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno inesperado no servidor.',
    },
  });
}
