import { createClient } from '@supabase/supabase-js';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Faltando a variável ${name} no .env`);
  return value;
}

const url = env('SUPABASE_URL');
const anonKey = env('SUPABASE_ANON_KEY');
const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');

const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

// cliente com a service key (acesso total), usado nas rotas
export const db = createClient(url, serviceKey, options);

// cliente separado só para login/refresh, pra não misturar sessões
export function authClient() {
  return createClient(url, anonKey, options);
}

export const BUCKET = 'event-images';
