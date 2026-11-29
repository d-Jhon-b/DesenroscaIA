import { ValidationDomainError } from '../errors/DomainError';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  private readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  public static create(raw: string): Email {
    const normalized = raw.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalized) || normalized.length > 255) {
      throw new ValidationDomainError('E-mail inválido.');
    }
    return new Email(normalized);
  }

  public toString(): string {
    return this.value;
  }
}
