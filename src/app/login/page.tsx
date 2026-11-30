"use client";
import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eef4fc] via-[#f5f6f8] to-[#fff3ee] p-6">
      <form action={action} className="card w-full max-w-sm space-y-5 p-7 shadow-xl shadow-gray-200/60">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-firm24-oranje text-sm font-bold text-white">OV</span>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Ondernemersverhalen</h1>
            <p className="text-xs text-gray-500">Firm24 · Ligo · alleen op uitnodiging</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">E-mailadres</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="password">Wachtwoord</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button className="btn w-full" disabled={pending}>{pending ? "Bezig met inloggen…" : "Inloggen"}</button>
      </form>
    </main>
  );
}
