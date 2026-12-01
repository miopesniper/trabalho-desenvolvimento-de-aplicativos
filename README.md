# EventFlow

Aplicativo de eventos feito para a disciplina de desenvolvimento mobile.

O projeto tem três partes:

- **app/** – aplicativo Android feito com React Native (Expo)
- **api/** – API feita em Node.js com Express
- **supabase/** – scripts SQL do banco de dados (PostgreSQL no Supabase)

O app só conversa com a API, e a API é quem acessa o banco, os usuários e as fotos no Supabase.

## Funcionalidades

- Login e logout, com a sessão salva no celular
- Lista de eventos com busca pelo nome
- Mapa com os eventos (ao tocar no marcador aparece nome, data, preço e o botão Ver detalhes)
- Detalhes do evento
- Cadastro e edição de evento com foto da câmera ou da galeria
- Cadastro e edição de categorias
- Cadastro e edição de locais (nome, latitude, longitude e endereço)
- Perfil do usuário com botão Sair

## Tecnologias

- React Native com Expo SDK 58, Expo Router e TypeScript
- Mapa com Leaflet + OpenStreetMap
- Node.js, Express, Zod e Multer
- Supabase (PostgreSQL, Auth e Storage)

## Banco de dados

No SQL Editor do Supabase, rodar os arquivos de `supabase/migrations` na ordem:

1. `001_schema.sql` – tabelas, view e bucket das fotos
2. `002_seed.sql` – dados de exemplo (opcional)
3. `003_api_only.sql` – remove o acesso direto ao banco
4. `004_grants_api.sql` – permissões para a API

Depois criar um usuário em Authentication > Users > Add user (marcando Auto Confirm User).

## API

```bash
cd api
npm install
cp .env.example .env
npm run dev
```

No `.env` vão a URL do projeto, a anon key e a service role key do Supabase (Project Settings > API).
A API roda na porta 3333.

A API também está publicada no Render: https://eventflow-api-6g3z.onrender.com
(no plano gratuito ela desliga depois de um tempo parada, então a primeira requisição pode demorar uns 30 segundos)

### Rotas

Todas as rotas, menos login e refresh, precisam do header `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
| POST | /auth/login | login com e-mail e senha |
| POST | /auth/refresh | renova o token |
| POST | /auth/logout | logout |
| GET | /auth/me | dados do usuário logado |
| GET | /events?search= | lista os eventos (com busca) |
| GET | /events/:id | detalhes do evento |
| POST | /events | cadastra evento |
| PUT | /events/:id | edita evento |
| POST | /uploads/image | envia a foto do evento |
| GET | /categories | lista categorias |
| POST | /categories | cadastra categoria |
| PUT | /categories/:id | edita categoria |
| GET | /locations | lista locais |
| POST | /locations | cadastra local |
| PUT | /locations/:id | edita local |

## App

```bash
cd app
npm install
cp .env.example .env
npx expo run:android
```

No `.env` vai o endereço da API: `https://eventflow-api-6g3z.onrender.com` para usar a API publicada,
ou `http://10.0.2.2:3333` para usar a API rodando no próprio computador pelo emulador.

## APK

O APK é gerado com o script `scripts/build-apk.ps1` (precisa do Android Studio, JDK 17 e do CMake 3.31.6 instalado pelo SDK Manager):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
```
