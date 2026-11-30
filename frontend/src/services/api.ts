function resolveApiBaseUrl(): string {
  const configuredUrl =
    import.meta.env.PUBLIC_BACKEND_URL ?? import.meta.env.VITE_API_URL;

  if (!configuredUrl || configuredUrl.trim() === '') {
    return '/api';
  }

  const trimmed = configuredUrl.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_STORAGE_KEY = 'desenroscaia:token:v1';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string = 'API_ERROR'
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  authenticated?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, authenticated = true } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authenticated) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = (await response.json().catch(() => null)) as {
    error?: { message?: string; code?: string };
  } | null;

  if (!response.ok) {
    throw new ApiClientError(
      data?.error?.message ?? 'Erro ao comunicar com o servidor.',
      response.status,
      data?.error?.code ?? 'HTTP_ERROR'
    );
  }

  return data as T;
}
