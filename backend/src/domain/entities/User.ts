import { Email } from '../value-objects/Email';
import { ValidationDomainError } from '../errors/DomainError';

export type AuthProviderType = 'local' | 'google' | 'hybrid';

export interface UserProps {
  id: string;
  name: string;
  email: Email;
  passwordHash: string | null;
  authProvider: AuthProviderType;
  firebaseUid: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  emailNotificationsEnabled: boolean;
  createdAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  public static create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash?: string | null;
    authProvider?: AuthProviderType;
    firebaseUid?: string | null;
    avatarUrl?: string | null;
    emailVerified?: boolean;
    emailNotificationsEnabled?: boolean;
    createdAt?: Date;
  }): User {
    const trimmedName = input.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      throw new ValidationDomainError('O nome deve ter entre 2 e 120 caracteres.');
    }

    const passwordHash = input.passwordHash ?? null;
    const firebaseUid = input.firebaseUid?.trim() || null;
    const authProvider: AuthProviderType =
      input.authProvider ??
      (passwordHash && firebaseUid
        ? 'hybrid'
        : firebaseUid
          ? 'google'
          : 'local');

    if (authProvider === 'local' && !passwordHash) {
      throw new ValidationDomainError('Hash de senha obrigatório.');
    }

    if ((authProvider === 'google' || authProvider === 'hybrid') && !firebaseUid) {
      throw new ValidationDomainError('Identificador da conta Google (UID) obrigatório.');
    }

    return new User({
      id: input.id,
      name: trimmedName,
      email: Email.create(input.email),
      passwordHash,
      authProvider,
      firebaseUid,
      avatarUrl: input.avatarUrl?.trim() || null,
      emailVerified: input.emailVerified ?? authProvider !== 'local',
      emailNotificationsEnabled: input.emailNotificationsEnabled ?? true,
      createdAt: input.createdAt ?? new Date(),
    });
  }

  public linkGoogleAccount(input: {
    firebaseUid: string;
    avatarUrl?: string | null;
    name?: string | null;
  }): User {
    const trimmedUid = input.firebaseUid.trim();
    if (!trimmedUid) {
      throw new ValidationDomainError('Identificador Google inválido.');
    }

    const nextProvider: AuthProviderType = this.props.passwordHash
      ? 'hybrid'
      : 'google';

    return new User({
      ...this.props,
      name:
        this.props.name.trim().length >= 2
          ? this.props.name
          : (input.name?.trim() || this.props.name),
      authProvider: nextProvider,
      firebaseUid: trimmedUid,
      avatarUrl: input.avatarUrl?.trim() || this.props.avatarUrl,
      emailVerified: true,
    });
  }

  public updatePreferences(input: {
    emailNotificationsEnabled?: boolean;
    name?: string;
  }): User {
    let nextName = this.props.name;
    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (trimmed.length < 2 || trimmed.length > 120) {
        throw new ValidationDomainError('O nome deve ter entre 2 e 120 caracteres.');
      }
      nextName = trimmed;
    }

    return new User({
      ...this.props,
      name: nextName,
      emailNotificationsEnabled:
        input.emailNotificationsEnabled ?? this.props.emailNotificationsEnabled,
    });
  }

  public get id(): string {
    return this.props.id;
  }

  public get name(): string {
    return this.props.name;
  }

  public get email(): string {
    return this.props.email.toString();
  }

  public get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  public get authProvider(): AuthProviderType {
    return this.props.authProvider;
  }

  public get firebaseUid(): string | null {
    return this.props.firebaseUid;
  }

  public get avatarUrl(): string | null {
    return this.props.avatarUrl;
  }

  public get emailVerified(): boolean {
    return this.props.emailVerified;
  }

  public get emailNotificationsEnabled(): boolean {
    return this.props.emailNotificationsEnabled;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }
}
