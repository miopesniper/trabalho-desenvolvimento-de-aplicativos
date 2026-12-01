import { Router } from 'express';
import { z } from 'zod';

import { HttpError, dbError } from '../errors.ts';
import { getUser } from '../middleware/auth.ts';
import { BUCKET, db } from '../supabase.ts';
import { getId } from './params.ts';

export const eventsRouter = Router();

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(120),
  description: z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((v) => v || null),
  event_date: z.iso.date('Data inválida.'),
  event_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Hora inválida.'),
  price: z.coerce.number().min(0, 'Preço inválido.'),
  category_id: z.coerce.number().int().positive('Escolha uma categoria.'),
  location_id: z.coerce.number().int().positive('Escolha um local.'),
  image_path: z.string().trim().min(1).nullish().transform((v) => v ?? null),
});

function imageUrl(path: string | null) {
  if (!path) return null;
  return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// a imagem tem que estar na pasta do próprio usuário
function checkImage(path: string | null, userId: string) {
  if (path && !path.startsWith(`${userId}/`)) {
    throw new HttpError(400, 'Imagem inválida.');
  }
}

async function findEvent(id: number) {
  const { data, error } = await db.from('events_with_details').select('*').eq('id', id).single();
  if (error) throw dbError(error);
  return data;
}

eventsRouter.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';

  let query = db.from('events_with_details').select('*').order('event_date').order('event_time');
  if (search) {
    const term = search.replace(/[\\%_]/g, (c) => `\\${c}`);
    query = query.ilike('name', `%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw dbError(error);
  res.json(data);
});

eventsRouter.get('/:id', async (req, res) => {
  res.json(await findEvent(getId(req)));
});

eventsRouter.post('/', async (req, res) => {
  const user = getUser(req);
  const body = schema.parse(req.body);
  checkImage(body.image_path, user.id);

  const { data, error } = await db
    .from('events')
    .insert({ ...body, image_url: imageUrl(body.image_path), created_by: user.id })
    .select('id')
    .single();
  if (error) throw dbError(error);

  res.status(201).json(await findEvent(data.id));
});

eventsRouter.put('/:id', async (req, res) => {
  const user = getUser(req);
  const id = getId(req);
  const body = schema.parse(req.body);

  const { data: old, error: oldError } = await db.from('events').select('image_path').eq('id', id).single();
  if (oldError) throw dbError(oldError);

  if (body.image_path !== old.image_path) checkImage(body.image_path, user.id);

  const { error } = await db
    .from('events')
    .update({ ...body, image_url: imageUrl(body.image_path) })
    .eq('id', id);
  if (error) throw dbError(error);

  // se trocou a foto, apaga a antiga
  if (old.image_path && old.image_path !== body.image_path) {
    await db.storage.from(BUCKET).remove([old.image_path]);
  }

  res.json(await findEvent(id));
});
