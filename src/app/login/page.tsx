"use client";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={action} className="card w-full max-w-sm space-y-4 p-6">
        <div>
          <h1 className="text-lg font-semibold">Ondernemersverhalen</h1>
          <p className="text-sm text-gray-500">Firm24 en Ligo. Alleen op uitnodiging.</p>
        </div>
        <div>
          <label className="label" htmlFor="email">E-mailadres</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Wachtwoord</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className="btn w-full justify-center" disabled={pending}>{pending ? "Bezig…" : "Inloggen"}</button>
      </form>
    </main>
  );
}
