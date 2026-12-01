import type { Request, RequestHandler } from 'express';

import { HttpError } from '../errors.ts';
import { db } from '../supabase.ts';

export type AuthUser = { id: string; email: string | null };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      token?: string;
    }
  }
}

// verifica o token enviado no header Authorization: Bearer <token>
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) {
    throw new HttpError(401, 'Faça login para continuar.');
  }

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    throw new HttpError(401, 'Sessão expirada, faça login novamente.');
  }

  req.user = { id: data.user.id, email: data.user.email ?? null };
  req.token = token;
  next();
};

export function getUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Faça login para continuar.');
  return req.user;
}
