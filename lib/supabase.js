const { createClient } = require('@supabase/supabase-js')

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
  return createClient(url, key, { auth: { persistSession: false } })
}

module.exports = { getServerSupabase }
