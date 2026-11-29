import { describe, expect, it } from 'vitest';
import { ValidationDomainError } from '../../src/domain/errors/DomainError';
import { parseAiTriageResponse } from '../../src/infrastructure/ai/parseAiResponse';
import { buildTriageUserMessage } from '../../src/infrastructure/ai/prompts';

describe('parseAiTriageResponse', () => {
  it('strips markdown json fences and normalizes unaccented domain fields', () => {
    const raw = `\`\`\`json
    {
      "contextoInferido": "evento",
      "demandas": [
        {
          "titulo": "Ajustar checkout mobile",
          "descricaoOriginal": "Botao de checkout quebrando no mobile",
          "categoria": "cliente",
          "urgencia": "alta",
          "esforco": "p",
          "proximoPasso": "Abrir DevTools em 375px e inspecionar o CSS",
          "justificativa": "Apresentacao amanha as 10h",
          "detalhes": "Passo 1: abrir DevTools\\nPasso 2: ajustar padding"
        },
        {
          "titulo": "Revisar slides",
          "descricaoOriginal": "Slides de sexta",
          "categoria": "Estudo",
          "urgencia": "Media",
          "esforco": "medio",
          "proximoPasso": "Validar topicos e tempo de fala",
          "justificativa": "Prazo na semana"
        }
      ]
    }
    \`\`\``;

    const parsed = parseAiTriageResponse(raw);
    expect(parsed.contextType).toBe('EVENTO');
    expect(parsed.demandas).toHaveLength(2);
    expect(parsed.demandas[0]).toMatchObject({
      titulo: 'Ajustar checkout mobile',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'P',
      detalhes: 'Passo 1: abrir DevTools\nPasso 2: ajustar padding',
    });
    expect(parsed.demandas[1]).toMatchObject({
      categoria: 'Estudo',
      urgencia: 'Média',
      esforco: 'M',
      detalhes: null,
    });
  });

  it('throws ValidationDomainError on malformed JSON or empty demandas array', () => {
    expect(() => parseAiTriageResponse('not json at all')).toThrow(
      ValidationDomainError
    );
    expect(() => parseAiTriageResponse('{ "demandas": [] }')).toThrow(
      ValidationDomainError
    );
  });

  it('builds structured prompt message with context and caveats when provided', () => {
    const autoMsg = buildTriageUserMessage('Lista de bolos');
    expect(autoMsg).toContain('AUTOMÁTICO');
    expect(autoMsg).toContain('Lista de bolos');

    const withCaveats = buildTriageUserMessage('Lista de bolos', 'Sem lactose', 'EVENTO');
    expect(withCaveats).toContain('CONTEXTO DEFINIDO PELO USUÁRIO: EVENTO');
    expect(withCaveats).toContain('RESSALVAS E DIRECIONAMENTO ADICIONAL');
    expect(withCaveats).toContain('Sem lactose');
    expect(withCaveats).toContain('Lista de bolos');
  });
});
