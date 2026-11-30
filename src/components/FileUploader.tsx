"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerFile } from "@/app/(app)/verhalen/actions";
import { slugify } from "@/lib/status";

export function FileUploader({ storyId, kind, accept, label }: { storyId: string; kind: string; accept?: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr(null);
    const supabase = createClient();
    try {
      for (const f of Array.from(files)) {
        const ext = f.name.includes(".") ? f.name.slice(f.name.lastIndexOf(".")) : "";
        const path = `${storyId}/${kind}/${Date.now()}-${slugify(f.name.replace(ext, "")) || "bestand"}${ext.toLowerCase()}`;
        const { error } = await supabase.storage.from("verhalen").upload(path, f, { contentType: f.type });
        if (error) throw error;
        await registerFile({ storyId, kind, path, name: f.name, mime: f.type, size: f.size });
      }
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload mislukt");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div>
      <input ref={ref} type="file" multiple accept={accept} className="hidden" onChange={(e) => upload(e.target.files)} />
      <button type="button" className="btn-secondary" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? "Uploaden…" : label}
      </button>
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
    </div>
  );
}
