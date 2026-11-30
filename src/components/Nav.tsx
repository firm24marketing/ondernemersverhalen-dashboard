"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBoard, IconCalendar, IconCheck, IconUsers } from "./icons";

const items = [
  { href: "/", label: "Pipeline", icon: IconBoard },
  { href: "/planning", label: "Planning", icon: IconCalendar },
  { href: "/live", label: "Live & afgevallen", icon: IconCheck },
];

export function Nav({ isAdmin, counts }: { isAdmin: boolean; counts?: Record<string, number> }) {
  const path = usePathname();
  const all = isAdmin ? [...items, { href: "/gebruikers", label: "Gebruikers", icon: IconUsers }] : items;
  return (
    <nav className="flex flex-col gap-0.5">
      {all.map((i) => {
        const active = i.href === "/" ? path === "/" || path.startsWith("/verhalen") : path.startsWith(i.href);
        const Icon = i.icon;
        return (
          <Link key={i.href} href={i.href}
            className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-firm24/10 font-medium text-firm24" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`}>
            <Icon className={`h-4 w-4 ${active ? "text-firm24" : "text-gray-400 group-hover:text-gray-600"}`} />
            <span className="flex-1">{i.label}</span>
            {counts?.[i.href] ? <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-firm24/15" : "bg-gray-100 text-gray-500"}`}>{counts[i.href]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
