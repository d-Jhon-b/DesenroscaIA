export type EffortValue = 'P' | 'M' | 'G';

export class Effort {
  private constructor(private readonly value: EffortValue) {}

  public static create(raw: string): Effort {
    const normalized = raw.trim().toUpperCase();
    if (normalized === 'P' || normalized === 'S' || normalized === 'PEQUENO') {
      return new Effort('P');
    }
    if (normalized === 'M' || normalized === 'MEDIO' || normalized === 'MÉDIO') {
      return new Effort('M');
    }
    if (normalized === 'G' || normalized === 'L' || normalized === 'GRANDE') {
      return new Effort('G');
    }
    return new Effort('M');
  }

  public toString(): EffortValue {
    return this.value;
  }
}
