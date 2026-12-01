import { app } from './app.ts';

const port = Number(process.env.PORT ?? 3333);

app.listen(port, '0.0.0.0', () => {
  console.log(`API rodando na porta ${port}`);
});
