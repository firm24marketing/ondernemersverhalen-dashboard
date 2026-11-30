import { cookies } from "next/headers";
import type { Brand } from "./types";

export type BrandFilter = Brand | "alle";

export async function getBrandFilter(): Promise<BrandFilter> {
  const v = (await cookies()).get("merk")?.value;
  return v === "firm24" || v === "ligo" ? v : "alle";
}
