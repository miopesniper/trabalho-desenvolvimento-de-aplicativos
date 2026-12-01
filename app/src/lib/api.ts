import * as SecureStore from 'expo-secure-store';

import type { Category, EventInput, EventWithDetails, Location, LocationInput, Profile } from './types';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

if (!API_URL) {
  throw new Error('Configure EXPO_PUBLIC_API_URL no arquivo .env (veja .env.example).');
}

const SESSION_KEY = 'eventflow.session';

export type Session = {
  access_token: string;
  refresh_token: string;
  expires_at: number; // segundos
  user: { id: string; email: string | null };
};

let session: Session | null = null;
let onSessionExpired: (() => void) | null = null;

export async function loadSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  session = raw ? (JSON.parse(raw) as Session) : null;
  return session;
}

async function saveSession(next: Session | null) {
  session = next;
  if (next) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(next));
  else await SecureStore.deleteItemAsync(SESSION_KEY);
}

export function setOnSessionExpired(callback: (() => void) | null) {
  onSessionExpired = callback;
}

export class ApiError extends Error {
  status: number;
  fields?: { field: string; message: string }[];
  constructor(status: number, message: string, fields?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      if (!session) return false;
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: session.refresh_token }),
        });
        if (!res.ok) return false;
        await saveSession((await res.json()) as Session);
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

type RequestOptions = { method?: string; body?: unknown; auth?: boolean };

async function request<T>(path: string, { method = 'GET', body, auth = true }: RequestOptions = {}): Promise<T> {
  // renova o token se estiver perto de expirar
  if (auth && session && session.expires_at * 1000 - Date.now() < 60_000) {
    await refreshSession();
  }

  const send = () => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const isForm = body instanceof FormData;
    if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
    if (auth && session) headers.Authorization = `Bearer ${session.access_token}`;
    return fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  };

  let res: Response;
  try {
    res = await send();
    if (res.status === 401 && auth && session && (await refreshSession())) {
      res = await send();
    }
  } catch (e) {
    console.warn(`[api] ${method} ${path} falhou:`, e);
    throw new ApiError(0, 'Não foi possível conectar à API. Verifique sua internet.');
  }

  if (res.status === 401 && auth) {
    await saveSession(null);
    onSessionExpired?.();
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? 'Erro inesperado.', data?.fields);
  }
  return data as T;
}

export const api = {
  async login(email: string, password: string) {
    const data = await request<Session>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    await saveSession(data);
    return data;
  },
  async logout() {
    try {
      if (session) await request<void>('/auth/logout', { method: 'POST' });
    } finally {
      await saveSession(null);
    }
  },
  me: () => request<Profile>('/auth/me'),

  listEvents: (search?: string) =>
    request<EventWithDetails[]>(
      `/events${search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`,
    ),
  getEvent: (id: number) => request<EventWithDetails>(`/events/${id}`),
  createEvent: (input: EventInput) =>
    request<EventWithDetails>('/events', { method: 'POST', body: input }),
  updateEvent: (id: number, input: EventInput) =>
    request<EventWithDetails>(`/events/${id}`, { method: 'PUT', body: input }),

  listCategories: () => request<Category[]>('/categories'),
  createCategory: (name: string) =>
    request<Category>('/categories', { method: 'POST', body: { name } }),
  updateCategory: (id: number, name: string) =>
    request<Category>(`/categories/${id}`, { method: 'PUT', body: { name } }),

  listLocations: () => request<Location[]>('/locations'),
  createLocation: (input: LocationInput) =>
    request<Location>('/locations', { method: 'POST', body: input }),
  updateLocation: (id: number, input: LocationInput) =>
    request<Location>(`/locations/${id}`, { method: 'PUT', body: input }),

  uploadImage(base64: string, mimeType = 'image/jpeg') {
    return request<{ path: string; url: string }>('/uploads/image', {
      method: 'POST',
      body: { image_base64: base64, mime_type: mimeType },
    });
  },
};
