"use client";
import { useActionState } from "react";
import { addUser, type AddUserState } from "./actions";

export function AddUserForm() {
  const [state, action, pending] = useActionState<AddUserState, FormData>(addUser, null);
  return (
    <form action={action} className="card space-y-3 p-4">
      <h2 className="font-medium">Iemand toegang geven</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className="label">E-mailadres</label><input name="email" type="email" required className="input" /></div>
        <div><label className="label">Naam</label><input name="name" className="input" /></div>
        <div><label className="label">Rol</label>
          <select name="role" className="input"><option value="member">Lid</option><option value="admin">Beheerder</option></select>
        </div>
      </div>
      <button className="btn" disabled={pending}>{pending ? "Bezig…" : "Account aanmaken"}</button>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state?.created && (
        <div className="rounded-md bg-green-50 p-3 text-sm">
          Account aangemaakt voor <b>{state.created.email}</b>. Tijdelijk wachtwoord:{" "}
          <code className="rounded bg-white px-1">{state.created.password}</code>
          <br />Geef dit persoonlijk door; de gebruiker kan het daarna wijzigen onder het eigen account. Dit wachtwoord wordt niet opnieuw getoond.
        </div>
      )}
    </form>
  );
}
