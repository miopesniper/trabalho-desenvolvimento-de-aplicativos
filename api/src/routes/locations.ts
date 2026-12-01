import { Router } from 'express';
import { z } from 'zod';

import { dbError } from '../errors.ts';
import { getUser } from '../middleware/auth.ts';
import { db } from '../supabase.ts';
import { getId } from './params.ts';

export const locationsRouter = Router();

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(100),
  latitude: z.coerce.number().min(-90, 'Latitude inválida.').max(90, 'Latitude inválida.'),
  longitude: z.coerce.number().min(-180, 'Longitude inválida.').max(180, 'Longitude inválida.'),
  address: z
    .string()
    .trim()
    .max(255)
    .nullish()
    .transform((v) => v || null),
});

const fields = 'id, name, latitude, longitude, address, created_at, updated_at';

locationsRouter.get('/', async (_req, res) => {
  const { data, error } = await db.from('locations').select(fields).order('name');
  if (error) throw dbError(error);
  res.json(data);
});

locationsRouter.get('/:id', async (req, res) => {
  const { data, error } = await db.from('locations').select(fields).eq('id', getId(req)).single();
  if (error) throw dbError(error);
  res.json(data);
});

locationsRouter.post('/', async (req, res) => {
  const body = schema.parse(req.body);
  const { data, error } = await db
    .from('locations')
    .insert({ ...body, created_by: getUser(req).id })
    .select(fields)
    .single();
  if (error) throw dbError(error);
  res.status(201).json(data);
});

locationsRouter.put('/:id', async (req, res) => {
  const body = schema.parse(req.body);
  const { data, error } = await db.from('locations').update(body).eq('id', getId(req)).select(fields).single();
  if (error) throw dbError(error);
  res.json(data);
});
