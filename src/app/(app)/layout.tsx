import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrent } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { Nav } from "@/components/Nav";
import { Meter } from "@/components/Meter";
import { IconLogout } from "@/components/icons";
import { PIPELINE } from "@/lib/status";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getCurrent();
  if (!user) redirect("/login");
  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="card max-w-sm space-y-3 p-6 text-sm">
          <p>Je account (<b>{user.email}</b>) heeft nog geen toegang. Vraag de beheerder om je toe te voegen.</p>
          <form action="/auth/uitloggen" method="post"><button className="btn-secondary">Uitloggen</button></form>
        </div>
      </main>
    );
  }
  const merk = await getBrandFilter();
  let pipelineQ = supabase.from("stories").select("id", { count: "exact", head: true }).in("status", PIPELINE);
  if (merk !== "alle") pipelineQ = pipelineQ.eq("brand", merk);
  const [{ data: fileBytes }, { data: dbBytes }, { count: inProgress }] = await Promise.all([
    supabase.rpc("storage_used_bytes"),
    supabase.rpc("database_size_bytes"),
    pipelineQ,
  ]);
  const MB = 1024 * 1024;
  const path = (await headers()).get("x-pathname") ?? "/";
  const opts = [
    { key: "alle", label: "Alle" },
    { key: "firm24", label: "Firm24" },
    { key: "ligo", label: "Ligo" },
  ];
  const initials = (profile.name || profile.email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x: string) => x[0]?.toUpperCase()).join("");

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-5 border-r border-gray-200/80 bg-white px-3 py-4">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-firm24-oranje text-xs font-bold text-white">OV</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-gray-900">Ondernemers&shy;verhalen</span>
            <span className="block text-[11px] text-gray-400">Firm24 · Ligo</span>
          </span>
        </Link>

        <div className="flex rounded-lg bg-gray-100 p-0.5 text-xs">
          {opts.map((o) => (
            <a key={o.key} href={`/merk?set=${o.key}&terug=${encodeURIComponent(path)}`}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 transition ${merk === o.key ? "bg-white font-medium text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}>
              {o.key !== "alle" && <span className={`h-1.5 w-1.5 rounded-full ${o.key === "ligo" ? "bg-ligo" : "bg-firm24"}`} />}
              {o.label}
            </a>
          ))}
        </div>

        <Nav isAdmin={profile.role === "admin"} counts={{ "/": inProgress ?? 0 }} />

        <div className="mt-auto space-y-4">
          <div className="space-y-3 rounded-lg bg-gray-50 p-3">
            <Meter label="Bestanden" used={Number(fileBytes ?? 0) / MB} limit={1000} unit="MB" />
            <Meter label="Database" used={Number(dbBytes ?? 0) / MB} limit={500} unit="MB" />
          </div>
          <div className="flex items-center gap-2.5 px-1">
            <Link href="/account" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 hover:bg-gray-50">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-firm24/10 text-xs font-semibold text-firm24">{initials}</span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-medium text-gray-800">{profile.name || "Mijn account"}</span>
                <span className="block truncate text-[11px] text-gray-400">{profile.email}</span>
              </span>
            </Link>
            <form action="/auth/uitloggen" method="post">
              <button title="Uitloggen" className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><IconLogout /></button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-7">{children}</main>
    </div>
  );
}
