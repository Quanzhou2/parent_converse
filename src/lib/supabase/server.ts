import { createClient } from "@supabase/supabase-js";

// Service-role client for server-only use. Never ship this key to the browser.
// All API routes use this — RLS is disabled in MVP.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  if (process.env.NODE_ENV !== "test") {
    console.warn(
      "[supabase] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing. DB writes will fail.",
    );
  }
}

export const supabaseAdmin = createClient(url ?? "", serviceKey ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
