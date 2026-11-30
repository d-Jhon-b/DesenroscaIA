import { Category, type CategoryValue } from '../value-objects/Category';
import { Effort, type EffortValue } from '../value-objects/Effort';
import { Urgency, type UrgencyValue } from '../value-objects/Urgency';
import { ValidationDomainError } from '../errors/DomainError';

export interface DemandProps {
  id: string;
  triageId: string;
  titulo: string;
  descricaoOriginal: string;
  categoria: Category;
  urgencia: Urgency;
  esforco: Effort;
  proximoPasso: string;
  justificativa: string;
  detalhes: string | null;
  dueDate: Date | null;
  concluida: boolean;
  ordem: number;
  createdAt: Date;
  updatedAt: Date;
}

export class Demand {
  private constructor(private props: DemandProps) {}

  public static create(input: {
    id: string;
    triageId: string;
    titulo: string;
    descricaoOriginal: string;
    categoria: string;
    urgencia: string;
    esforco: string;
    proximoPasso: string;
    justificativa: string;
    detalhes?: string | null;
    dueDate?: Date | string | null;
    concluida?: boolean;
    ordem?: number;
    createdAt?: Date;
    updatedAt?: Date;
  }): Demand {
    const titulo = input.titulo.trim();
    if (!titulo || titulo.length > 120) {
      throw new ValidationDomainError('O título da demanda deve ter entre 1 e 120 caracteres.');
    }

    const proximoPasso = input.proximoPasso.trim();
    if (!proximoPasso) {
      throw new ValidationDomainError('O próximo passo é obrigatório.');
    }

    const now = new Date();
    return new Demand({
      id: input.id,
      triageId: input.triageId,
      titulo,
      descricaoOriginal: input.descricaoOriginal.trim() || titulo,
      categoria: Category.create(input.categoria),
      urgencia: Urgency.create(input.urgencia),
      esforco: Effort.create(input.esforco),
      proximoPasso,
      justificativa: input.justificativa.trim() || 'Prioridade definida na triagem.',
      detalhes: input.detalhes?.trim() || null,
      dueDate: Demand.parseDueDate(input.dueDate),
      concluida: input.concluida ?? false,
      ordem: input.ordem ?? 0,
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now,
    });
  }

  public get id(): string {
    return this.props.id;
  }

  public get triageId(): string {
    return this.props.triageId;
  }

  public get titulo(): string {
    return this.props.titulo;
  }

  public get descricaoOriginal(): string {
    return this.props.descricaoOriginal;
  }

  public get categoria(): CategoryValue {
    return this.props.categoria.toString();
  }

  public get urgencia(): UrgencyValue {
    return this.props.urgencia.toString();
  }

  public get urgencyWeight(): number {
    return this.props.urgencia.weight;
  }

  public get esforco(): EffortValue {
    return this.props.esforco.toString();
  }

  public get proximoPasso(): string {
    return this.props.proximoPasso;
  }

  public get justificativa(): string {
    return this.props.justificativa;
  }

  public static parseDueDate(raw?: Date | string | null): Date | null {
    if (!raw) return null;
    if (raw instanceof Date) {
      return Number.isNaN(raw.getTime()) ? null : raw;
    }
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T12:00:00.000Z`
      : trimmed;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  public get detalhes(): string | null {
    return this.props.detalhes;
  }

  public get dueDate(): Date | null {
    return this.props.dueDate;
  }

  public get concluida(): boolean {
    return this.props.concluida;
  }

  public get ordem(): number {
    return this.props.ordem;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public update(changes: {
    titulo?: string;
    descricaoOriginal?: string;
    categoria?: string;
    urgencia?: string;
    esforco?: string;
    proximoPasso?: string;
    justificativa?: string;
    detalhes?: string | null;
    dueDate?: Date | string | null;
    concluida?: boolean;
    ordem?: number;
  }): void {
    if (changes.titulo !== undefined) {
      const trimmed = changes.titulo.trim();
      if (!trimmed || trimmed.length > 120) {
        throw new ValidationDomainError('O título da demanda deve ter entre 1 e 120 caracteres.');
      }
      this.props.titulo = trimmed;
    }

    if (changes.descricaoOriginal !== undefined) {
      this.props.descricaoOriginal = changes.descricaoOriginal.trim();
    }

    if (changes.categoria !== undefined) {
      this.props.categoria = Category.create(changes.categoria);
    }

    if (changes.urgencia !== undefined) {
      this.props.urgencia = Urgency.create(changes.urgencia);
    }

    if (changes.esforco !== undefined) {
      this.props.esforco = Effort.create(changes.esforco);
    }

    if (changes.proximoPasso !== undefined) {
      const trimmed = changes.proximoPasso.trim();
      if (!trimmed) {
        throw new ValidationDomainError('O próximo passo é obrigatório.');
      }
      this.props.proximoPasso = trimmed;
    }

    if (changes.justificativa !== undefined) {
      this.props.justificativa = changes.justificativa.trim();
    }

    if (changes.detalhes !== undefined) {
      this.props.detalhes = changes.detalhes ? changes.detalhes.trim() || null : null;
    }

    if (changes.dueDate !== undefined) {
      this.props.dueDate = Demand.parseDueDate(changes.dueDate);
    }

    if (changes.concluida !== undefined) {
      this.props.concluida = changes.concluida;
    }

    if (changes.ordem !== undefined) {
      this.props.ordem = changes.ordem;
    }

    this.props.updatedAt = new Date();
  }
}
