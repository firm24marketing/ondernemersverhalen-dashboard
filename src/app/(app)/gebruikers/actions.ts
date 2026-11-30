"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function assertAdmin() {
  const { profile } = await requireUser();
  if (profile?.role !== "admin") throw new Error("Alleen voor beheerders");
}

export type AddUserState = { error?: string; created?: { email: string; password: string } } | null;

export async function addUser(_: AddUserState, form: FormData): Promise<AddUserState> {
  await assertAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const role = form.get("role") === "admin" ? "admin" : "member";
  if (!email) return { error: "Vul een e-mailadres in." };
  const password = Array.from(crypto.getRandomValues(new Uint8Array(12)))
    .map((b) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 56]).join("");

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) return { error: error?.message ?? "Aanmaken mislukt." };
  const { error: pErr } = await admin.from("profiles").insert({ id: data.user.id, email, name: name || null, role });
  if (pErr) return { error: pErr.message };
  revalidatePath("/gebruikers");
  return { created: { email, password } };
}

export async function removeUser(form: FormData) {
  await assertAdmin();
  const id = String(form.get("id"));
  const { user } = await requireUser();
  if (id === user.id) return;
  await createAdminClient().auth.admin.deleteUser(id);
  revalidatePath("/gebruikers");
}
