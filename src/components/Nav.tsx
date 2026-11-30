"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Pipeline" },
  { href: "/planning", label: "Planning" },
  { href: "/live", label: "Live" },
  { href: "/cta", label: "CTA 'Tot slot'" },
];

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const all = isAdmin ? [...items, { href: "/gebruikers", label: "Gebruikers" }] : items;
  return (
    <nav className="flex flex-col gap-1">
      {all.map((i) => {
        const active = i.href === "/" ? path === "/" || path.startsWith("/verhalen") : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href}
            className={`rounded-md px-3 py-2 text-sm ${active ? "bg-firm24/10 font-medium text-firm24" : "text-gray-700 hover:bg-gray-100"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
