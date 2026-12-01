import { Router } from 'express';
import { z } from 'zod';

import { dbError } from '../errors.ts';
import { getUser } from '../middleware/auth.ts';
import { db } from '../supabase.ts';
import { getId } from './params.ts';

export const categoriesRouter = Router();

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome.').max(60),
});

const fields = 'id, name, created_at, updated_at';

categoriesRouter.get('/', async (_req, res) => {
  const { data, error } = await db.from('categories').select(fields).order('name');
  if (error) throw dbError(error);
  res.json(data);
});

categoriesRouter.get('/:id', async (req, res) => {
  const { data, error } = await db.from('categories').select(fields).eq('id', getId(req)).single();
  if (error) throw dbError(error);
  res.json(data);
});

categoriesRouter.post('/', async (req, res) => {
  const body = schema.parse(req.body);
  const { data, error } = await db
    .from('categories')
    .insert({ ...body, created_by: getUser(req).id })
    .select(fields)
    .single();
  if (error) throw dbError(error);
  res.status(201).json(data);
});

categoriesRouter.put('/:id', async (req, res) => {
  const body = schema.parse(req.body);
  const { data, error } = await db.from('categories').update(body).eq('id', getId(req)).select(fields).single();
  if (error) throw dbError(error);
  res.json(data);
});
