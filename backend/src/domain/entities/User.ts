import { Email } from '../value-objects/Email';
import { ValidationDomainError } from '../errors/DomainError';

export interface UserProps {
  id: string;
  name: string;
  email: Email;
  passwordHash: string;
  createdAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  public static create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    createdAt?: Date;
  }): User {
    const trimmedName = input.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      throw new ValidationDomainError('O nome deve ter entre 2 e 120 caracteres.');
    }

    if (!input.passwordHash) {
      throw new ValidationDomainError('Hash de senha obrigatório.');
    }

    return new User({
      id: input.id,
      name: trimmedName,
      email: Email.create(input.email),
      passwordHash: input.passwordHash,
      createdAt: input.createdAt ?? new Date(),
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

  public get passwordHash(): string {
    return this.props.passwordHash;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }
}
