/**
 * Public Supabase settings read from environment variables.
 * The real values live in .env.local (and later in Vercel), never in this file.
 * Connection to Supabase is added in the next step.
 */
export function getPublicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  return {
    url,
    anonKey,
    isConfigured: url.length > 0 && anonKey.length > 0,
  };
}
