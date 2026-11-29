export type UrgencyValue = 'Alta' | 'Média' | 'Baixa';

const URGENCY_WEIGHT: Record<UrgencyValue, number> = {
  Alta: 3,
  Média: 2,
  Baixa: 1,
};

export class Urgency {
  private constructor(private readonly value: UrgencyValue) {}

  public static create(raw: string): Urgency {
    const normalized = raw
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (normalized === 'alta' || normalized === 'high' || normalized === 'urgente') {
      return new Urgency('Alta');
    }
    if (normalized === 'media' || normalized === 'medium' || normalized === 'normal') {
      return new Urgency('Média');
    }
    if (normalized === 'baixa' || normalized === 'low') {
      return new Urgency('Baixa');
    }

    return new Urgency('Média');
  }

  public toString(): UrgencyValue {
    return this.value;
  }

  public get weight(): number {
    return URGENCY_WEIGHT[this.value];
  }
}
