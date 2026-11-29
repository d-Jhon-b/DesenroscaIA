import { describe, expect, it } from 'vitest';
import { Demand } from '../../src/domain/entities/Demand';
import { Triage } from '../../src/domain/entities/Triage';
import { User } from '../../src/domain/entities/User';
import { ValidationDomainError } from '../../src/domain/errors/DomainError';

describe('Domain Entities and Triage Aggregate', () => {
  it('validates User invariants', () => {
    const user = User.create({
      id: 'user-1',
      name: '  Ana Silva  ',
      email: 'ANA@EXAMPLE.COM',
      passwordHash: 'hashed-secret',
    });

    expect(user.name).toBe('Ana Silva');
    expect(user.email).toBe('ana@example.com');

    expect(() =>
      User.create({
        id: 'user-2',
        name: 'A',
        email: 'a@example.com',
        passwordHash: 'hashed-secret',
      })
    ).toThrow(ValidationDomainError);
  });

  it('sorts demands automatically by urgency weight (Alta > Média > Baixa)', () => {
    const low = Demand.create({
      id: 'd-1',
      triageId: 't-1',
      titulo: 'Organizar pastas',
      descricaoOriginal: 'Organizar pastas',
      categoria: 'Pessoal',
      urgencia: 'Baixa',
      esforco: 'P',
      proximoPasso: 'Criar pastas por disciplina',
      justificativa: 'Sem prazo imediato',
      ordem: 0,
    });

    const high = Demand.create({
      id: 'd-2',
      triageId: 't-1',
      titulo: 'Corrigir botão checkout',
      descricaoOriginal: 'Ajuste no botão de checkout',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'P',
      proximoPasso: 'Abrir DevTools em viewport mobile',
      justificativa: 'Apresentação amanhã às 10h',
      ordem: 1,
    });

    const medium = Demand.create({
      id: 'd-3',
      triageId: 't-1',
      titulo: 'Revisar slides',
      descricaoOriginal: 'Revisar slides de sexta',
      categoria: 'Estudo',
      urgencia: 'Média',
      esforco: 'M',
      proximoPasso: 'Validar sequência de tópicos',
      justificativa: 'Prazo na semana',
      ordem: 2,
    });

    const triage = Triage.create({
      id: 't-1',
      userId: 'user-1',
      title: 'Semana corrida',
      rawInput: 'Preciso corrigir o checkout, revisar slides e organizar pastas.',
      demands: [low, medium, high],
    });

    expect(triage.demands.map((d) => d.urgencia)).toEqual(['Alta', 'Média', 'Baixa']);
  });

  it('activates and revokes public sharing token on Triage aggregate', () => {
    const triage = Triage.create({
      id: 't-2',
      userId: 'user-1',
      title: 'Sprint atual',
      rawInput: 'Entregar API de triagem e testar fluxo completo.',
    });

    expect(triage.isPublic).toBe(false);
    expect(triage.shareToken).toBeNull();

    triage.activateSharing('share-token-abc');
    expect(triage.isPublic).toBe(true);
    expect(triage.shareToken).toBe('share-token-abc');

    triage.revokeSharing();
    expect(triage.isPublic).toBe(false);
    expect(triage.shareToken).toBeNull();
  });

  it('updates Demand fields and validates constraints', () => {
    const demand = Demand.create({
      id: 'd-1',
      triageId: 't-1',
      titulo: 'Responder João',
      descricaoOriginal: 'Responder João sobre divisão',
      categoria: 'Equipe',
      urgencia: 'Média',
      esforco: 'P',
      proximoPasso: 'Enviar mensagem com lista de tarefas',
      justificativa: 'Desbloqueia o grupo',
    });

    demand.update({ urgencia: 'Alta', concluida: true });
    expect(demand.urgencia).toBe('Alta');
    expect(demand.concluida).toBe(true);

    expect(() => demand.update({ proximoPasso: '   ' })).toThrow(ValidationDomainError);
  });
});
