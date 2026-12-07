import type { User } from '../types/models';
import { apiRequest } from './api';

export interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  register(input: { name: string; email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: input,
      authenticated: false,
    });
  },

  login(input: { email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      authenticated: false,
    });
  },

  loginWithGoogle(idToken: string) {
    return apiRequest<AuthResponse>('/auth/google', {
      method: 'POST',
      body: { idToken },
      authenticated: false,
    });
  },

  me() {
    return apiRequest<{ user: User }>('/auth/me');
  },

  updatePreferences(input: {
    emailNotificationsEnabled?: boolean;
    name?: string;
  }) {
    return apiRequest<{ user: User }>('/auth/preferences', {
      method: 'PATCH',
      body: input,
    });
  },
};
