import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type DbError = { code?: string; message?: string };

// traduz os códigos de erro do postgres
export function dbError(error: DbError): HttpError {
  switch (error.code) {
    case '23505':
      return new HttpError(409, 'Já existe um registro com esse nome.');
    case '23503':
      return new HttpError(400, 'Categoria ou local não existe.');
    case '23514':
      return new HttpError(400, 'Valor inválido.');
    case 'PGRST116':
      return new HttpError(404, 'Registro não encontrado.');
    default:
      console.error(error);
      return new HttpError(500, 'Erro no banco de dados.');
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Dados inválidos.',
      fields: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'A imagem deve ter no máximo 5 MB.' : 'Erro no envio da imagem.';
    res.status(400).json({ error: msg });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'A imagem deve ter no máximo 5 MB.' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido.' });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno.' });
};
