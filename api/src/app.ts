import cors from 'cors';
import express from 'express';

import { HttpError, errorHandler } from './errors.ts';
import { requireAuth } from './middleware/auth.ts';
import { authRouter } from './routes/auth.ts';
import { categoriesRouter } from './routes/categories.ts';
import { eventsRouter } from './routes/events.ts';
import { locationsRouter } from './routes/locations.ts';
import { uploadsRouter } from './routes/uploads.ts';

export const app = express();

app.use(cors());
app.use('/uploads', express.json({ limit: '8mb' })); // imagem em base64 é maior
app.use(express.json({ limit: '1mb' }));

// log das requisições
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});

app.get('/', (_req, res) => {
  res.json({ name: 'EventFlow API', status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/categories', requireAuth, categoriesRouter);
app.use('/locations', requireAuth, locationsRouter);
app.use('/events', requireAuth, eventsRouter);
app.use('/uploads', requireAuth, uploadsRouter);

app.use(() => {
  throw new HttpError(404, 'Rota não encontrada.');
});

app.use(errorHandler);
