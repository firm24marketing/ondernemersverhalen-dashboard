"use server";
import { requireUser } from "@/lib/supabase/server";

export async function updateAccount(_: string | null, form: FormData) {
  const { supabase, user } = await requireUser();
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  await supabase.from("profiles").update({ name: name || null }).eq("id", user.id);
  if (password) {
    if (password.length < 10) return "Kies een wachtwoord van minimaal 10 tekens.";
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return error.message;
  }
  return "Opgeslagen.";
}
