"use client";
import { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import UPNG from "upng-js";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { registerFile } from "@/app/(app)/verhalen/actions";
import { slugify } from "@/lib/status";

const W = 1920;
const H = 1080;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Afbeelding kon niet worden geladen"));
    img.src = src;
  });
}

/**
 * Vervangt de Canva + TinyPNG-stap: kies een foto, sleep/zoom naar het 16:9-kader,
 * en sla op als [Bedrijf].png op 1920x1080, gecomprimeerd zoals TinyPNG (256 kleuren).
 */
export function PhotoTool({
  storyId, companyName, altText, originals,
}: {
  storyId: string; companyName: string; altText: string;
  originals: { name: string; url: string }[];
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [quality, setQuality] = useState<"256" | "0">("256");
  const [alt, setAlt] = useState(altText);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  const onComplete = useCallback((_: Area, px: Area) => setArea(px), []);

  function pickFile(f: File | undefined) {
    if (!f) return;
    setNewFile(f);
    setSrc(URL.createObjectURL(f));
    setZoom(1); setMsg(null);
  }

  async function save() {
    if (!src || !area) return;
    setBusy(true); setMsg(null);
    try {
      const supabase = createClient();
      // origineel bewaren als het een nieuw bestand is
      if (newFile) {
        const ext = newFile.name.slice(newFile.name.lastIndexOf(".")).toLowerCase();
        const p = `${storyId}/foto_origineel/${Date.now()}-${slugify(companyName) || "foto"}${ext}`;
        const { error } = await supabase.storage.from("verhalen").upload(p, newFile, { contentType: newFile.type });
        if (error) throw error;
        await registerFile({ storyId, kind: "foto_origineel", path: p, name: newFile.name, mime: newFile.type, size: newFile.size });
      }

      const img = await loadImage(src);
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, W, H);
      const rgba = ctx.getImageData(0, 0, W, H).data.buffer;
      const png = UPNG.encode([rgba], W, H, Number(quality));
      const blob = new Blob([png], { type: "image/png" });

      const name = `${companyName || "foto"}.png`;
      const path = `${storyId}/foto_definitief/${Date.now()}-${slugify(companyName) || "foto"}.png`;
      const { error } = await supabase.storage.from("verhalen").upload(path, blob, { contentType: "image/png" });
      if (error) throw error;
      await registerFile({ storyId, kind: "foto_definitief", path, name, mime: "image/png", size: blob.size, width: W, height: H, altText: alt });
      setMsg(`Opgeslagen: ${name} (${(blob.size / 1024).toFixed(0)} kB)`);
      setSrc(null); setNewFile(null);
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Opslaan mislukt");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-3 p-4">
      <h3 className="font-medium">Foto op formaat maken (1920 × 1080)</h3>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="btn-secondary cursor-pointer">
          Nieuwe foto kiezen
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
        </label>
        {originals.map((o) => (
          <button key={o.url} type="button" className="btn-secondary text-xs"
            onClick={() => { setSrc(o.url); setNewFile(null); setZoom(1); setMsg(null); }}>
            Bewerk {o.name}
          </button>
        ))}
      </div>

      {src && (
        <>
          <div className="relative aspect-video w-full overflow-hidden rounded-md bg-gray-900">
            <Cropper image={src} crop={crop} zoom={zoom} aspect={16 / 9} onCropChange={setCrop}
              onZoomChange={setZoom} onCropComplete={onComplete} minZoom={1} maxZoom={4} objectFit="horizontal-cover" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label">Zoom</label>
              <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full" /></div>
            <div><label className="label">Compressie</label>
              <select className="input" value={quality} onChange={(e) => setQuality(e.target.value as "256" | "0")}>
                <option value="256">Zoals TinyPNG (256 kleuren, klein)</option>
                <option value="0">Verliesvrij (groter bestand)</option>
              </select></div>
            <div><label className="label">Alt-tekst</label><input className="input" value={alt} onChange={(e) => setAlt(e.target.value)} /></div>
          </div>
          <button type="button" className="btn" disabled={busy || !area} onClick={save}>{busy ? "Bezig…" : `Opslaan als ${companyName || "foto"}.png`}</button>
        </>
      )}
      {msg && <p className="text-sm text-gray-600">{msg}</p>}
    </div>
  );
}
