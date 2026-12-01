// testa a conexão com o banco: node --env-file=.env scripts/check-db.ts
import { createClient } from '@supabase/supabase-js';

const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

for (const table of ['categories', 'locations', 'events', 'profiles', 'events_with_details']) {
  const { count, error } = await db.from(table).select('*', { count: 'exact', head: true });
  console.log(table, error ? `ERRO: ${error.message}` : `${count} registros`);
}

const { data: bucket, error } = await db.storage.getBucket('event-images');
console.log('bucket event-images', error ? `ERRO: ${error.message}` : bucket.public ? 'ok (público)' : 'não é público');

const { data: users } = await db.auth.admin.listUsers();
console.log('usuários', users?.users.length ?? 0);
