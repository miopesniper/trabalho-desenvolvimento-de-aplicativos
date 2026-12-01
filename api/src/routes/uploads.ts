import { randomUUID } from 'node:crypto';

import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';

import { HttpError } from '../errors.ts';
import { getUser } from '../middleware/auth.ts';
import { BUCKET, db } from '../supabase.ts';

export const uploadsRouter = Router();

const MAX_SIZE = 5 * 1024 * 1024;

const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE } });

async function saveImage(userId: string, buffer: Buffer, type: string) {
  const ext = extensions[type];
  if (!ext) throw new HttpError(400, 'Formato de imagem não suportado.');
  if (buffer.length === 0 || buffer.length > MAX_SIZE) {
    throw new HttpError(400, 'A imagem deve ter no máximo 5 MB.');
  }

  const path = `${userId}/${Date.now()}-${randomUUID()}.${ext}`;
  const { error } = await db.storage.from(BUCKET).upload(path, buffer, { contentType: type });
  if (error) {
    console.error(error);
    throw new HttpError(500, 'Erro ao salvar a imagem.');
  }

  return { path, url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}

// aceita a imagem em base64 (usado pelo app) ou como arquivo no campo "image"
uploadsRouter.post('/image', upload.single('image'), async (req, res) => {
  const userId = getUser(req).id;

  if (req.file) {
    res.status(201).json(await saveImage(userId, req.file.buffer, req.file.mimetype));
    return;
  }

  const body = z
    .object({ image_base64: z.string().min(1), mime_type: z.string().default('image/jpeg') })
    .parse(req.body);
  const base64 = body.image_base64.replace(/^data:[^;]+;base64,/, '');
  res.status(201).json(await saveImage(userId, Buffer.from(base64, 'base64'), body.mime_type));
});
