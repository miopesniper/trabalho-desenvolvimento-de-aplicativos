import type { Request } from 'express';
import { z } from 'zod';

import { HttpError } from '../errors.ts';

export function getId(req: Request): number {
  const result = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!result.success) throw new HttpError(400, 'ID inválido.');
  return result.data;
}
