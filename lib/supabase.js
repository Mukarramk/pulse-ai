const { createClient } = require('@supabase/supabase-js')

// Fail loudly if SUPABASE_SERVICE_ROLE_KEY holds a public (anon/publishable) key. With RLS locked
// down, such a key makes every query fail with "permission denied", which otherwise looks like
// an empty site. A clear message here shows up in the Vercel function logs.
function assertServiceRoleKey(key) {
  let role = null
  if (key.startsWith('sb_publishable_')) role = 'publishable'
  else if (key.split('.').length === 3) {
    try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role || null } catch {}
  }
  if (role && role !== 'service_role') {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY contains a "' + role + '" key, not the service_role/secret key. ' +
      'Copy the secret key from Supabase > Project Settings > API Keys, update the Vercel env var and redeploy.'
    )
  }
}

/**
 * Server-only Supabase client using the service-role key.
 * Never import this from client-side code. Because every database access in
 * this app now happens on the server, the anon key is not used at all, so
 * Row Level Security can deny anon access to every table.
 */
function getServerSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase environment variables are not set')
  assertServiceRoleKey(key)
  return createClient(url, key, { auth: { persistSession: false } })
}

module.exports = { getServerSupabase }
