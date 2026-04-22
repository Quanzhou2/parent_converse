import { createClient } from "@supabase/supabase-js";

// Anon-key client. Scaffolded for when we add real auth; currently unused
// because the MVP keeps Supabase server-side only.
export function createBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return createClient(url, anonKey);
}
