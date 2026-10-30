import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await admin.auth.admin.listUsers();
if (error) {
  console.error('Auth admin check failed:', error.message);
  process.exit(1);
}
console.log('Auth OK. Existing auth users:', data.users.length);

const { count, error: profilesError } = await admin
  .from('profiles')
  .select('*', { count: 'exact', head: true });
if (profilesError) {
  console.error('profiles check failed:', profilesError.message);
  process.exit(1);
}
console.log('Database OK. Rows in profiles:', count);