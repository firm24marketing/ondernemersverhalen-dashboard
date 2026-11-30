import { redirect } from "next/navigation";

// CTA-beheer is uit het dashboard gehaald; de varianten staan nog in de database (cta_variants).
export default function CtaPage() {
  redirect("/");
}
