import { describe, expect, it } from 'vitest';
import { ValidationDomainError } from '../../src/domain/errors/DomainError';
import { Category } from '../../src/domain/value-objects/Category';
import { Effort } from '../../src/domain/value-objects/Effort';
import { Email } from '../../src/domain/value-objects/Email';
import { TriageContext } from '../../src/domain/value-objects/TriageContext';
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

  describe('TriageContext', () => {
    it('normalizes explicit context values and falls back to OUTROS', () => {
      expect(TriageContext.create('trabalho').toString()).toBe('TRABALHO');
      expect(TriageContext.create('dia a dia').toString()).toBe('DIA A DIA');
      expect(TriageContext.create('servico').toString()).toBe('SERVIÇO');
      expect(TriageContext.create('evento').toString()).toBe('EVENTO');
      expect(TriageContext.create('desconhecido').toString()).toBe('OUTROS');
    });

    it('infers context from keywords and defaults to OUTROS when ambiguous', () => {
      expect(
        TriageContext.inferFromText('Receita de bolo de cenoura com modo de preparo').toString()
      ).toBe('EVENTO');
      expect(
        TriageContext.inferFromText('Corrigir bug no checkout antes da reuniao da sprint').toString()
      ).toBe('TRABALHO');
      expect(
        TriageContext.inferFromText('Anotacao aleatoria sem palavras especificas').toString()
      ).toBe('OUTROS');
    });
  });
});
