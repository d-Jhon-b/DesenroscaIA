export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string = 'DOMAIN_ERROR'
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationDomainError extends DomainError {
  constructor(message: string, code: string = 'VALIDATION_ERROR') {
    super(message, code);
    this.name = 'ValidationDomainError';
  }
}

export class NotFoundDomainError extends DomainError {
  constructor(message: string) {
    super(message, 'NOT_FOUND');
    this.name = 'NotFoundDomainError';
  }
}

export class ConflictDomainError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT');
    this.name = 'ConflictDomainError';
  }
}

export class UnauthorizedDomainError extends DomainError {
  constructor(message: string) {
    super(message, 'UNAUTHORIZED');
    this.name = 'UnauthorizedDomainError';
  }
}

export class ForbiddenDomainError extends DomainError {
  constructor(message: string) {
    super(message, 'FORBIDDEN');
    this.name = 'ForbiddenDomainError';
  }
}

export class RateLimitDomainError extends DomainError {
  constructor(message: string, code: string = 'DAILY_AI_QUOTA_EXCEEDED') {
    super(message, code);
    this.name = 'RateLimitDomainError';
  }
}
