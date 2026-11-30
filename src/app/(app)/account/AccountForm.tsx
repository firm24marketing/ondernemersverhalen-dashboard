"use client";
import { useActionState } from "react";
import { updateAccount } from "./actions";

export function AccountForm({ name, email }: { name: string; email: string }) {
  const [msg, action, pending] = useActionState(updateAccount, null);
  return (
    <form action={action} className="card space-y-3 p-4">
      <p className="text-sm text-gray-500">{email}</p>
      <div><label className="label">Naam</label><input name="name" defaultValue={name} className="input" /></div>
      <div><label className="label">Nieuw wachtwoord (leeg laten = niet wijzigen)</label>
        <input name="password" type="password" autoComplete="new-password" className="input" /></div>
      <button className="btn" disabled={pending}>Opslaan</button>
      {msg && <p className="text-sm text-gray-600">{msg}</p>}
    </form>
  );
}
