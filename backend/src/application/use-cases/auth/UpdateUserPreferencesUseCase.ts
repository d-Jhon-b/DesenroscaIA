import type { User } from '../../../domain/entities/User';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';

export interface UpdateUserPreferencesInput {
  userId: string;
  emailNotificationsEnabled?: boolean;
  name?: string;
}

export class UpdateUserPreferencesUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  public async execute(input: UpdateUserPreferencesInput): Promise<User> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundDomainError('Usuário não encontrado.');
    }

    const updated = user.updatePreferences({
      emailNotificationsEnabled: input.emailNotificationsEnabled,
      name: input.name,
    });

    return this.userRepository.update(updated);
  }
}
