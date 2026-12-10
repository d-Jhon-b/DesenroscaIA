import { describe, expect, it } from 'vitest';
import type { AiDemandResult } from '../../src/application/ports/IAiTriageProvider';
import { enrichDemandsWithSourceDetails } from '../../src/infrastructure/ai/enrichDemandDetails';
import { buildTriageUserMessage } from '../../src/infrastructure/ai/prompts';

const SEVEN_CAKES_PROMPT = `ugestões de Bolo dos funcionários

nome: Ana Silva
Bolo de cenoura fofinho com cobertura de chocolate
3 cenouras médias, 3 ovos, 1 xícara de óleo, 2 xícaras de farinha de trigo, 1 xícara de açúcar, 1 colher de sopa de fermento
200 g de chocolate meio amargo, 1 caixinha de creme de leite
Formato:
Bolo retangular tradicional em forma untada.
Modo de preparo:
Bata no liquidificador as cenouras, os ovos e o óleo até ficar homogêneo. Transfira para uma tigela, misture o açúcar e a farinha aos poucos, incorpore o fermento e asse a 180 °C por cerca de 40 minutos. Derreta o chocolate com o creme de leite e cubra o bolo ainda morno.
Sugestão para servir:
Corte em quadrados e sirva com café passado na hora ou chá mate gelado.

nome: Bruno Costa
Bolo de fubá cremoso
1 xícara de fubá, 1 xícara de leite, 1 xícara de açúcar, 3 ovos, 2 colheres de sopa de manteiga, 50 g de queijo ralado, 1 colher de chá de fermento
Canela em pó a gosto para polvilhar
Formato:
Bolo redondo de bordas baixas com textura cremosa no centro.
Modo de preparo:
Bata todos os ingredientes no liquidificador por cerca de 3 minutos até obter uma mistura líquida. Despeje em forma untada e enfarinhada e leve ao forno médio a 180 °C por aproximadamente 45 minutos, até dourar.
Sugestão para servir:
Sirva em fatias mornas acompanhadas de café preto sem açúcar ou requeijão de corte.

nome: Camila Rocha
Bolo de limão com glacê cítrico
2 xícaras de farinha de trigo, 1 e 1/2 xícara de açúcar, 3 ovos, 1/2 xícara de óleo, 1/2 xícara de suco de limão, raspas de 2 limões, 1 colher de sopa de fermento
1 e 1/2 xícara de açúcar de confeiteiro e suco de limão até dar ponto de calda
Formato:
Bolo de furo no meio (tipo pudim/forma de cone) coberto com calda brilhante.
Modo de preparo:
Bata os ovos, o açúcar, o óleo e o suco de limão. Misture a farinha e as raspas, finalize com o fermento e asse a 180 °C por 35 minutos. Depois de frio, espalhe o glacê por cima deixando escorrer nas laterais.
Sugestão para servir:
Acompanha muito bem chá verde, chá de hortelã ou um café expresso suave no lanche da tarde.

nome: Gabriela Souza
Bolo de laranja integral com calda
2 laranjas médias inteiras (sem sementes e sem o miolo branco duro), 3 ovos, 1/2 xícara de óleo, 1 e 1/2 xícara de açúcar, 2 xícaras de farinha de trigo, 1 colher de sopa de fermento
Suco de 1 laranja e 3 colheres de sopa de açúcar
Formato:
Bolo redondo ou de furo no meio bem úmido e perfumado.
Modo de preparo:
Bata no liquidificador as laranjas cortadas, os ovos, o óleo e o açúcar. Misture a farinha e o fermento delicadamente e asse a 180 °C por 40 minutos. Ferva o suco com o açúcar por 2 minutinhos e despeje sobre o bolo recém-saído do forno.
Sugestão para servir:`;

function makeShortDemand(
  titulo: string,
  detalhes: string | null
): AiDemandResult {
  return {
    titulo,
    descricaoOriginal: titulo,
    categoria: 'Equipe',
    urgencia: 'Média',
    esforco: 'M',
    proximoPasso: 'Separar ingredientes',
    justificativa: 'Sugestão de bolo da equipe.',
    detalhes,
    prazoEm: null,
  };
}

describe('Rich Details Preservation (Prompt + Deterministic Safety Net)', () => {
  it('injeta diretriz obrigatória de completude na mensagem enviada à IA para textos ricos', () => {
    const message = buildTriageUserMessage(SEVEN_CAKES_PROMPT, null, 'AUTO');
    expect(message).toContain('DIRETRIZ OBRIGATÓRIA DE COMPLETUDE PARA "detalhes"');
    expect(message).toContain('NÃO resuma nem corte nenhuma informação');
  });

  it('recupera integralmente autor, ingredientes, formato, preparo e servir quando o Hydrogen devolve detalhes enxutos', () => {
    const shortHydrogenOutput: AiDemandResult[] = [
      makeShortDemand(
        'Bolo de cenoura fofinho com cobertura de chocolate',
        'Bolo retangular com cobertura de chocolate.'
      ),
      makeShortDemand('Bolo de fubá cremoso', null),
      makeShortDemand(
        'Bolo de limão com glacê cítrico',
        'Assar por 35 min e colocar glacê.'
      ),
      makeShortDemand(
        'Bolo de laranja integral com calda',
        'Bolo de laranja com calda.'
      ),
    ];

    const enriched = enrichDemandsWithSourceDetails(
      SEVEN_CAKES_PROMPT,
      shortHydrogenOutput
    );

    expect(enriched[0].detalhes).toContain('Responsável: Ana Silva');
    expect(enriched[0].detalhes).toContain('Ingredientes: 3 cenouras médias');
    expect(enriched[0].detalhes).toContain('200 g de chocolate meio amargo');
    expect(enriched[0].detalhes).toContain('Formato: Bolo retangular tradicional');
    expect(enriched[0].detalhes).toContain('Modo de preparo: Bata no liquidificador');
    expect(enriched[0].detalhes).toContain('Sugestão para servir: Corte em quadrados');

    expect(enriched[1].detalhes).toContain('Responsável: Bruno Costa');
    expect(enriched[1].detalhes).toContain('50 g de queijo ralado');
    expect(enriched[1].detalhes).toContain('45 minutos');

    expect(enriched[2].detalhes).toContain('Responsável: Camila Rocha');
    expect(enriched[2].detalhes).toContain('raspas de 2 limões');

    expect(enriched[3].detalhes).toContain('Responsável: Gabriela Souza');
    expect(enriched[3].detalhes).toContain('2 laranjas médias inteiras');
    expect(enriched[3].detalhes).not.toContain('Sugestão para servir:');
  });

  it('mantém detalhes como null em tarefas corporativas curtas sem instruções ricas', () => {
    const shortWorkText =
      'Ajustar botão de checkout no mobile antes de amanhã 10h e revisar slides do seminário de sexta.';
    const workDemands: AiDemandResult[] = [
      makeShortDemand('Ajustar botão de checkout no mobile', null),
    ];

    const result = enrichDemandsWithSourceDetails(shortWorkText, workDemands);
    expect(result[0].detalhes).toBeNull();
  });
});
