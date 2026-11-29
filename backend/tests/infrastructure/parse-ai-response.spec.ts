import { describe, expect, it } from 'vitest';
import { ValidationDomainError } from '../../src/domain/errors/DomainError';
import { parseAiTriageResponse } from '../../src/infrastructure/ai/parseAiResponse';
import { buildTriageUserMessage } from '../../src/infrastructure/ai/prompts';

describe('parseAiTriageResponse', () => {
  it('strips markdown json fences and normalizes unaccented domain fields', () => {
    const raw = `\`\`\`json
    {
      "demandas": [
        {
          "titulo": "Ajustar checkout mobile",
          "descricaoOriginal": "Botao de checkout quebrando no mobile",
          "categoria": "cliente",
          "urgencia": "alta",
          "esforco": "p",
          "proximoPasso": "Abrir DevTools em 375px e inspecionar o CSS",
          "justificativa": "Apresentacao amanha as 10h"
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

    const demands = parseAiTriageResponse(raw);
    expect(demands).toHaveLength(2);
    expect(demands[0]).toMatchObject({
      titulo: 'Ajustar checkout mobile',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'P',
    });
    expect(demands[1]).toMatchObject({
      categoria: 'Estudo',
      urgencia: 'Média',
      esforco: 'M',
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

  it('builds structured prompt message with caveats when provided', () => {
    expect(buildTriageUserMessage('Lista de bolos')).toBe('Lista de bolos');
    const withCaveats = buildTriageUserMessage('Lista de bolos', 'Sem lactose');
    expect(withCaveats).toContain('RESSALVAS / PONTOS DE IMPORTÂNCIA');
    expect(withCaveats).toContain('Sem lactose');
    expect(withCaveats).toContain('Lista de bolos');
  });
});
