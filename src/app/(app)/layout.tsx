import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { Nav } from "@/components/Nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    return (
      <main className="p-10 text-sm">
        Je account ({data.user.email}) heeft nog geen toegang. Vraag de beheerder om je toe te voegen.
        <form action="/auth/uitloggen" method="post" className="mt-4"><button className="btn-secondary">Uitloggen</button></form>
      </main>
    );
  }
  const merk = await getBrandFilter();
  const { data: sizes } = await supabase.from("story_files").select("size_bytes");
  const usedMb = (sizes ?? []).reduce((t, f) => t + (f.size_bytes ?? 0), 0) / 1024 / 1024;
  const pct = Math.min(100, (usedMb / 1024) * 100);
  const path = (await headers()).get("x-pathname") ?? "/";
  const opts = [
    { key: "alle", label: "Alle" },
    { key: "firm24", label: "Firm24" },
    { key: "ligo", label: "Ligo" },
  ];

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col gap-6 border-r border-gray-200 bg-white p-4">
        <Link href="/" className="px-3 text-sm font-semibold">Ondernemersverhalen</Link>
        <div className="flex rounded-md bg-gray-100 p-1 text-xs">
          {opts.map((o) => (
            <a key={o.key} href={`/merk?set=${o.key}&terug=${encodeURIComponent(path)}`}
              className={`flex-1 rounded px-2 py-1 text-center ${merk === o.key ? "bg-white font-medium shadow-sm" : "text-gray-600"}`}>
              {o.label}
            </a>
          ))}
        </div>
        <Nav isAdmin={profile.role === "admin"} />
        <div className="mt-auto space-y-2 px-3 text-xs text-gray-500">
          <div title="Bestanden in Supabase-opslag (gratis limiet 1 GB)">
            <div className="mb-1 flex justify-between"><span>Opslag</span><span>{usedMb.toFixed(0)} MB / 1 GB</span></div>
            <div className="h-1.5 rounded bg-gray-100"><div className={`h-1.5 rounded ${pct > 80 ? "bg-rose-500" : "bg-firm24"}`} style={{ width: `${Math.max(pct, 1)}%` }} /></div>
          </div>
          <Link href="/account" className="block truncate hover:text-gray-800">{profile.name || profile.email}</Link>
          <form action="/auth/uitloggen" method="post"><button className="hover:text-gray-800">Uitloggen</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
