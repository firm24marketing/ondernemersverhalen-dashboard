"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Eenvoudige teksteditor: alinea's, vet en cursief.
 * Opslag als markdown: lege regel tussen alinea's, **vet**, *cursief*.
 * Plakken uit Google Docs behoudt vet/cursief en alinea's, de rest wordt platte tekst.
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function mdToHtml(md: string) {
  const blocks = md.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return "<p><br></p>";
  return blocks.map((b) => {
    let t = b;
    // oude notatie: "## Kop" -> vet, "> citaat" -> cursief
    if (t.startsWith("## ")) t = `**${t.slice(3).split("\n")[0]}**` + (t.includes("\n") ? "\n" + t.split("\n").slice(1).join("\n") : "");
    if (t.startsWith(">")) t = `*${t.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ")}*`;
    const html = esc(t)
      .replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([\s\S]+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
    return `<p>${html}</p>`;
  }).join("");
}

function isBold(el: HTMLElement) {
  const tag = el.tagName;
  const fw = el.style?.fontWeight;
  if (fw) return fw === "bold" || Number(fw) >= 600;
  return tag === "B" || tag === "STRONG";
}
function isItalic(el: HTMLElement) {
  const fs = el.style?.fontStyle;
  if (fs) return fs === "italic";
  return el.tagName === "I" || el.tagName === "EM";
}

const BLOCK = new Set(["P", "DIV", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "TR"]);

/** Zet (geplakte of bewerkte) HTML om naar markdown met alleen alinea's, vet en cursief. */
export function htmlToMd(root: Node): string {
  const paras: string[] = [];
  let cur = "";
  const flush = () => { const t = cur.replace(/[ \t]+/g, " ").trim(); if (t) paras.push(t); cur = ""; };

  const walk = (node: Node, bold: boolean, italic: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? "").replace(/\s+/g, " ");
      if (!text.trim()) { cur += text ? " " : ""; return; }
      const lead = text.match(/^\s*/)![0] ? " " : "";
      const trail = text.match(/\s*$/)![0] ? " " : "";
      let core = text.trim();
      if (italic) core = `*${core}*`;
      if (bold) core = `**${core}**`;
      cur += lead + core + trail;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === "BR") { flush(); return; }
    if (["STYLE", "SCRIPT", "META"].includes(el.tagName)) return;
    const block = BLOCK.has(el.tagName);
    if (block) flush();
    // een expliciete font-weight/font-style (Google Docs) gaat voor op wat erboven geldt
    const b = el.style?.fontWeight ? isBold(el) : bold || isBold(el);
    const i = el.style?.fontStyle ? isItalic(el) : italic || isItalic(el);
    el.childNodes.forEach((c) => walk(c, b, i));
    if (block) flush();
  };
  root.childNodes.forEach((c) => walk(c, false, false));
  flush();
  // samenvoegen van aangrenzende markeringen: "**a** **b**" blijft leesbaar, "****" weg
  return paras.map((p) => p.replace(/\*\*\*\*/g, "").replace(/(?<!\*)\*\*(?!\*)\s*\*\*(?!\*)/g, " ")).join("\n\n");
}

export function RichTextEditor({ name, initial }: { name: string; initial: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [md, setMd] = useState(initial);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = mdToHtml(initial);
  }, [initial]);

  const sync = () => { if (ref.current) setMd(htmlToMd(ref.current)); };
  const cmd = (c: "bold" | "italic") => { document.execCommand(c); ref.current?.focus(); sync(); };

  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const html = e.clipboardData.getData("text/html");
    let pasted: string;
    if (html) {
      const doc = new DOMParser().parseFromString(html, "text/html");
      pasted = htmlToMd(doc.body);
    } else {
      pasted = e.clipboardData.getData("text/plain").replace(/\r\n/g, "\n").replace(/\n(?!\n)/g, "\n\n");
    }
    document.execCommand("insertHTML", false, mdToHtml(pasted));
    sync();
  };

  return (
    <div className="rounded-md border border-gray-300 bg-white focus-within:border-firm24 focus-within:ring-2 focus-within:ring-firm24/20">
      <div className="flex gap-1 border-b border-gray-200 p-1.5">
        <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("bold"); }} className="rounded px-2.5 py-1 text-sm font-bold hover:bg-gray-100" title="Vet (Cmd+B)">B</button>
        <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("italic"); }} className="rounded px-2.5 py-1 text-sm italic hover:bg-gray-100" title="Cursief (Cmd+I)">I</button>
        <span className="ml-auto self-center pr-2 text-xs text-gray-400">Plakken uit Google Docs behoudt vet en cursief</span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={sync}
        onBlur={sync}
        onPaste={onPaste}
        className="min-h-[28rem] p-4 text-sm leading-relaxed outline-none [&_p]:mb-3"
      />
      <input type="hidden" name={name} value={md} />
    </div>
  );
}
