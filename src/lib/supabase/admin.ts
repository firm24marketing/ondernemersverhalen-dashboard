import "server-only";
import { createClient } from "@supabase/supabase-js";

// Alleen server-side gebruiken (gebruikersbeheer). Sleutel staat in een Vercel env var.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
