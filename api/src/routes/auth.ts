import type { Session } from '@supabase/supabase-js';
import { Router } from 'express';
import { z } from 'zod';

import { HttpError, dbError } from '../errors.ts';
import { getUser, requireAuth } from '../middleware/auth.ts';
import { authClient, db } from '../supabase.ts';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

function toResponse(session: Session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at,
    user: { id: session.user.id, email: session.user.email ?? null },
  };
}

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const { data, error } = await authClient().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.session) {
    if (error?.code === 'email_not_confirmed') {
      throw new HttpError(401, 'E-mail ainda não confirmado.');
    }
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  }
  res.json(toResponse(data.session));
});

authRouter.post('/refresh', async (req, res) => {
  const { refresh_token } = z.object({ refresh_token: z.string().min(1) }).parse(req.body);
  const { data, error } = await authClient().auth.refreshSession({ refresh_token });
  if (error || !data.session) {
    throw new HttpError(401, 'Sessão expirada, faça login novamente.');
  }
  res.json(toResponse(data.session));
});

authRouter.post('/logout', requireAuth, async (req, res) => {
  await db.auth.admin.signOut(req.token!, 'local');
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = getUser(req);
  const { data, error } = await db
    .from('profiles')
    .select('id, full_name, email, avatar_url, created_at')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw dbError(error);

  res.json(data ?? { id: user.id, full_name: null, email: user.email, avatar_url: null, created_at: null });
});
