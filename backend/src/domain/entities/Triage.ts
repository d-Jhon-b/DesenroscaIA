import type { Demand } from './Demand';
import { ValidationDomainError } from '../errors/DomainError';
import {
  TriageContext,
  type TriageContextValue,
} from '../value-objects/TriageContext';

export interface TriageProps {
  id: string;
  userId: string;
  title: string;
  rawInput: string;
  caveats: string | null;
  contextType: TriageContext;
  aiProvider: string;
  shareToken: string | null;
  isPublic: boolean;
  demands: Demand[];
  createdAt: Date;
  updatedAt: Date;
}

export class Triage {
  private constructor(private props: TriageProps) {}

  public static create(input: {
    id: string;
    userId: string;
    title: string;
    rawInput: string;
    caveats?: string | null;
    contextType?: string | null;
    aiProvider?: string;
    shareToken?: string | null;
    isPublic?: boolean;
    demands?: Demand[];
    createdAt?: Date;
    updatedAt?: Date;
  }): Triage {
    const title = input.title.trim();
    if (!title || title.length > 160) {
      throw new ValidationDomainError('O título da triagem deve ter entre 1 e 160 caracteres.');
    }

    const rawInput = input.rawInput.trim();
    if (rawInput.length < 10 || rawInput.length > 15000) {
      throw new ValidationDomainError('O texto da triagem deve ter entre 10 e 15.000 caracteres.');
    }

    const normalizedCaveats = input.caveats?.trim() || null;
    if (normalizedCaveats && normalizedCaveats.length > 2000) {
      throw new ValidationDomainError('As ressalvas devem ter no máximo 2.000 caracteres.');
    }

    const now = new Date();
    const triage = new Triage({
      id: input.id,
      userId: input.userId,
      title,
      rawInput,
      caveats: normalizedCaveats,
      contextType: TriageContext.create(input.contextType),
      aiProvider: input.aiProvider ?? 'mock',
      shareToken: input.shareToken ?? null,
      isPublic: input.isPublic ?? false,
      demands: input.demands ?? [],
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now,
    });

    triage.sortDemandsByPriority();
    return triage;
  }

  public get id(): string {
    return this.props.id;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get title(): string {
    return this.props.title;
  }

  public get rawInput(): string {
    return this.props.rawInput;
  }

  public get caveats(): string | null {
    return this.props.caveats;
  }

  public get contextType(): TriageContextValue {
    return this.props.contextType.toString();
  }

  public get aiProvider(): string {
    return this.props.aiProvider;
  }

  public get shareToken(): string | null {
    return this.props.shareToken;
  }

  public get isPublic(): boolean {
    return this.props.isPublic;
  }

  public get demands(): Demand[] {
    return [...this.props.demands];
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public sortDemandsByPriority(): void {
    this.props.demands.sort((a, b) => {
      if (b.urgencyWeight !== a.urgencyWeight) {
        return b.urgencyWeight - a.urgencyWeight;
      }
      return a.ordem - b.ordem;
    });
  }

  public activateSharing(token: string): void {
    this.props.shareToken = token;
    this.props.isPublic = true;
    this.props.updatedAt = new Date();
  }

  public revokeSharing(): void {
    this.props.shareToken = null;
    this.props.isPublic = false;
    this.props.updatedAt = new Date();
  }
}
