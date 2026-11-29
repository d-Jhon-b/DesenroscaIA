import { describe, expect, it } from 'vitest';
import { ValidationDomainError } from '../../src/domain/errors/DomainError';
import { Category } from '../../src/domain/value-objects/Category';
import { Effort } from '../../src/domain/value-objects/Effort';
import { Email } from '../../src/domain/value-objects/Email';
import { Urgency } from '../../src/domain/value-objects/Urgency';

describe('Domain Value Objects', () => {
  describe('Email', () => {
    it('normalizes valid email to lowercase and trims whitespace', () => {
      const email = Email.create('  Dev.User@Example.COM  ');
      expect(email.toString()).toBe('dev.user@example.com');
    });

    it('throws ValidationDomainError for invalid email', () => {
      expect(() => Email.create('invalid-email')).toThrow(ValidationDomainError);
    });
  });

  describe('Urgency', () => {
    it('normalizes accented, unaccented, and English urgency variants', () => {
      expect(Urgency.create('alta').toString()).toBe('Alta');
      expect(Urgency.create('Media').toString()).toBe('Média');
      expect(Urgency.create('low').toString()).toBe('Baixa');
      expect(Urgency.create('unknown').toString()).toBe('Média');
    });

    it('assigns descending priority weights for Alta > Média > Baixa', () => {
      expect(Urgency.create('Alta').weight).toBeGreaterThan(Urgency.create('Média').weight);
      expect(Urgency.create('Média').weight).toBeGreaterThan(Urgency.create('Baixa').weight);
    });
  });

  describe('Effort', () => {
    it('normalizes effort sizes with safe fallback to M', () => {
      expect(Effort.create('p').toString()).toBe('P');
      expect(Effort.create('médio').toString()).toBe('M');
      expect(Effort.create('grande').toString()).toBe('G');
      expect(Effort.create('invalid').toString()).toBe('M');
    });
  });

  describe('Category', () => {
    it('maps domain categories and falls back to Pessoal', () => {
      expect(Category.create('Estudo').toString()).toBe('Estudo');
      expect(Category.create('cliente').toString()).toBe('Freela');
      expect(Category.create('grupo').toString()).toBe('Equipe');
      expect(Category.create('outro').toString()).toBe('Pessoal');
    });
  });
});
