export type CategoryValue = 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal';

export class Category {
  private constructor(private readonly value: CategoryValue) {}

  public static create(raw: string): Category {
    const normalized = raw
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (normalized.includes('estud') || normalized.includes('facul') || normalized.includes('aula')) {
      return new Category('Estudo');
    }
    if (normalized.includes('freel') || normalized.includes('client') || normalized.includes('trabalh')) {
      return new Category('Freela');
    }
    if (normalized.includes('equip') || normalized.includes('grup') || normalized.includes('time')) {
      return new Category('Equipe');
    }
    if (normalized.includes('pesso')) {
      return new Category('Pessoal');
    }
    return new Category('Pessoal');
  }

  public toString(): CategoryValue {
    return this.value;
  }
}
