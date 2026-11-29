export type TriageContextValue =
  | 'TRABALHO'
  | 'DIA A DIA'
  | 'SERVIÇO'
  | 'EVENTO'
  | 'OUTROS';

export type TriageContextInput = TriageContextValue | 'AUTO';

export class TriageContext {
  private constructor(private readonly value: TriageContextValue) {}

  public static create(raw?: string | null): TriageContext {
    if (!raw) {
      return new TriageContext('OUTROS');
    }

    const normalized = raw
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (normalized === 'TRABALHO' || normalized === 'WORK') {
      return new TriageContext('TRABALHO');
    }
    if (
      normalized === 'DIA A DIA' ||
      normalized === 'DIA_A_DIA' ||
      normalized === 'ROTINA' ||
      normalized === 'DAILY'
    ) {
      return new TriageContext('DIA A DIA');
    }
    if (normalized === 'SERVICO' || normalized === 'SERVICE') {
      return new TriageContext('SERVIÇO');
    }
    if (normalized === 'EVENTO' || normalized === 'EVENT' || normalized === 'FESTA') {
      return new TriageContext('EVENTO');
    }

    return new TriageContext('OUTROS');
  }

  public static inferFromText(rawText: string): TriageContext {
    const normalized = rawText
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const score = (keywords: string[]) =>
      keywords.reduce((acc, word) => acc + (normalized.includes(word) ? 1 : 0), 0);

    const scores: Array<{ context: TriageContextValue; points: number }> = [
      {
        context: 'EVENTO',
        points: score([
          'evento',
          'festa',
          'aniversario',
          'confraternizacao',
          'receita',
          'bolo',
          'cardapio',
          'convidado',
          'churrasco',
          'casamento',
          'modo de preparo',
          'ingredientes',
        ]),
      },
      {
        context: 'SERVIÇO',
        points: score([
          'orcamento',
          'cliente',
          'freela',
          'contrato',
          'manutencao',
          'instalacao',
          'fornecedor',
          'visita tecnica',
          'proposta',
          'servico',
        ]),
      },
      {
        context: 'TRABALHO',
        points: score([
          'sprint',
          'reuniao',
          'deploy',
          'pull request',
          'checkout',
          'bug',
          'relatorio',
          'equipe',
          'gestor',
          'deadline',
          'projeto',
          'apresentacao',
        ]),
      },
      {
        context: 'DIA A DIA',
        points: score([
          'mercado',
          'comprar',
          'conta',
          'medico',
          'academia',
          'limpar',
          'organizar',
          'casa',
          'farmacia',
          'rotina',
          'pagar',
        ]),
      },
    ];

    scores.sort((a, b) => b.points - a.points);
    if (scores[0].points === 0) {
      return new TriageContext('OUTROS');
    }
    return new TriageContext(scores[0].context);
  }

  public toString(): TriageContextValue {
    return this.value;
  }
}
