import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // aangeroepen vanuit een Server Component: middleware ververst de sessie
          }
        },
      },
    },
  );
}

/**
 * Huidige gebruiker + profiel, één keer per request (gedeeld door layout, pagina en acties).
 * getClaims() controleert het inlogtoken lokaal, zonder extra rondje naar Supabase.
 */
export const getCurrent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", claims.sub).maybeSingle();
  return { supabase, user: { id: claims.sub as string, email: (claims.email as string) ?? "" }, profile };
});

export async function requireUser() {
  const { supabase, user, profile } = await getCurrent();
  if (!user) throw new Error("Niet ingelogd");
  return { supabase, user, profile };
}
