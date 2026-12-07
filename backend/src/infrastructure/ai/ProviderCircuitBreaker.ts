import { DomainError } from '../../domain/errors/DomainError';

export interface CircuitBreakerState {
  openedAt: number;
  openUntil: number;
  reason: string;
}

export interface ErrorClassification {
  isAvailabilityError: boolean;
  shouldOpenCircuit: boolean;
  shouldFailFast: boolean;
}

const DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;

const CIRCUIT_OPEN_PATTERNS: RegExp[] = [
  /\b401\b/i,
  /\b403\b/i,
  /\b404\b/i,
  /\b429\b/i,
  /invalid[_\s-]?api[_\s-]?key/i,
  /api[_\s-]?key[_\s-]?invalid/i,
  /not[_\s-]?found/i,
  /model[_\s-]?not[_\s-]?found/i,
  /no longer available/i,
  /decommissioned/i,
  /resource[_\s-]?exhausted/i,
  /quota/i,
  /rate[_\s-]?limit/i,
];

const TRANSIENT_UNAVAILABLE_PATTERNS: RegExp[] = [
  /\b500\b/i,
  /\b502\b/i,
  /\b503\b/i,
  /\b504\b/i,
  /overloaded/i,
  /service[_\s-]?unavailable/i,
  /timeout/i,
  /timed[_\s-]?out/i,
  /econnrefused/i,
  /enotfound/i,
  /fetch failed/i,
  /network/i,
];

export function classifyProviderError(error: unknown): ErrorClassification {
  if (error instanceof DomainError) {
    return {
      isAvailabilityError: false,
      shouldOpenCircuit: false,
      shouldFailFast: true,
    };
  }

  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
      ? (error as { status: number }).status
      : null;

  const message = error instanceof Error ? error.message : String(error ?? '');

  if (
    status === 401 ||
    status === 403 ||
    status === 404 ||
    status === 429 ||
    CIRCUIT_OPEN_PATTERNS.some((pattern) => pattern.test(message))
  ) {
    return {
      isAvailabilityError: true,
      shouldOpenCircuit: true,
      shouldFailFast: false,
    };
  }

  if (
    (status !== null && status >= 500) ||
    TRANSIENT_UNAVAILABLE_PATTERNS.some((pattern) => pattern.test(message))
  ) {
    return {
      isAvailabilityError: true,
      shouldOpenCircuit: false,
      shouldFailFast: false,
    };
  }

  return {
    isAvailabilityError: false,
    shouldOpenCircuit: false,
    shouldFailFast: true,
  };
}

export class ProviderCircuitBreaker {
  private readonly circuits = new Map<string, CircuitBreakerState>();

  constructor(private readonly cooldownMs: number = DEFAULT_COOLDOWN_MS) {}

  public isOpen(providerName: string, now: number = Date.now()): boolean {
    const state = this.circuits.get(providerName);
    if (!state) {
      return false;
    }
    if (now >= state.openUntil) {
      this.circuits.delete(providerName);
      return false;
    }
    return true;
  }

  public getRemainingCooldownSeconds(
    providerName: string,
    now: number = Date.now()
  ): number {
    const state = this.circuits.get(providerName);
    if (!state || now >= state.openUntil) {
      return 0;
    }
    return Math.ceil((state.openUntil - now) / 1000);
  }

  public open(
    providerName: string,
    reason: string,
    now: number = Date.now()
  ): void {
    this.circuits.set(providerName, {
      openedAt: now,
      openUntil: now + this.cooldownMs,
      reason: reason.slice(0, 240),
    });
  }

  public recordSuccess(providerName: string): void {
    this.circuits.delete(providerName);
  }

  public reset(): void {
    this.circuits.clear();
  }
}
