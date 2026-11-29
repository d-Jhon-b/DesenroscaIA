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

  me() {
    return apiRequest<{ user: User }>('/auth/me');
  },
};
