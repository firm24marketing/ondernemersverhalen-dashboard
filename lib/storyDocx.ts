import { Document, ExternalHyperlink, Packer, Paragraph, TextRun, LineRuleType, PageOrientation } from "docx";
import { interviewParagraphs } from "./interviewDocx";
import { toRuns, type InterviewDocInput } from "./interview";

/**
 * Verhaal + interview als één Word-bestand, om als bijlage naar de ondernemer te mailen (mail 3).
 * Opmaak van het verhaal = de vaste huisopmaak van de maandagtaak (make_docx.js):
 * Letter staand, Calibri 11, enkele regelafstand, geen spatie voor/na, lege regel tussen blokken,
 * titel Calibri 14 vet met de namen na " - " in Aptos 12 vet, kop vet direct boven de tekst,
 * pull quote cursief, gekrulde aanhalingstekens. Daarna op een nieuwe pagina het interview
 * in dezelfde opmaak als de interviewdownload.
 *
 * Verhaal-markdown in het dashboard: alinea's gescheiden door een lege regel; een alinea die helemaal
 * **vet** is = tussenkop; een alinea die helemaal *cursief* is = pull quote. Oude notatie "## Kop"
 * en "> citaat" wordt ook herkend. Een eerste regel "# Titel" of "Ondernemersverhaal ..." wordt overgeslagen.
 */

const half = (n: number) => n * 2;
const SINGLE = { line: 240, lineRule: LineRuleType.AUTO };
const BLACK = "000000";

export interface StoryDocInput extends InterviewDocInput {
  story: string;
}

export function storyTitle({ lang, company, names }: Pick<StoryDocInput, "lang" | "company" | "names">) {
  const prefix = lang === "en" ? "Entrepreneurial Story" : "Ondernemersverhaal";
  const who = names.filter(Boolean).join(" & ");
  return `${prefix} ${company}${who ? ` - ${who}` : ""}`.replace(/\s+/g, " ").trim();
}

export function storyFileName(input: Pick<StoryDocInput, "lang" | "company" | "names">) {
  return `${storyTitle(input).replace(/[\\/:*?"<>|]+/g, "-")}.docx`;
}

/** Rechte aanhalingstekens en apostrofs naar gekrulde, zoals in de huisopmaak. */
function smart(s: string) {
  return s
    .replace(/(^|[\s(\[{‘'])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s(\[{])'/g, "$1‘")
    .replace(/'/g, "’");
}

type Block = { kind: "kop" | "quote" | "p"; text: string };

export function storyBlocks(md: string): Block[] {
  const blocks = (md ?? "").replace(/\r\n?/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (blocks[0] && /^#\s|^(ondernemersverhaal|entrepreneurial story)\b/i.test(blocks[0])) blocks.shift();
  const out: Block[] = [];
  for (const b of blocks) {
    if (b.startsWith("## ")) {
      const [head, ...rest] = b.split("\n");
      out.push({ kind: "kop", text: head.slice(3).trim() });
      if (rest.join(" ").trim()) out.push({ kind: "p", text: rest.join(" ").trim() });
      continue;
    }
    if (b.startsWith(">")) {
      out.push({ kind: "quote", text: b.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ").trim() });
      continue;
    }
    const one = b.replace(/\s*\n\s*/g, " ").trim();
    const bold = one.match(/^\*\*([^*][\s\S]*?)\*\*$/);
    if (bold && !bold[1].includes("**")) { out.push({ kind: "kop", text: bold[1].trim() }); continue; }
    const ital = one.match(/^\*([^*\s][\s\S]*?)\*$/);
    if (ital && !ital[1].includes("*")) { out.push({ kind: "quote", text: ital[1].trim() }); continue; }
    out.push({ kind: "p", text: one });
  }
  return out;
}

function runs(text: string, opts: { bold?: boolean; italics?: boolean } = {}) {
  return toRuns(smart(text)).map((r) => {
    const o = {
      text: r.text, font: "Calibri", size: half(11), color: BLACK,
      bold: opts.bold || r.bold, italics: opts.italics || r.italic,
    };
    return r.link
      ? new ExternalHyperlink({ link: r.link, children: [new TextRun({ ...o, color: "1155CC", underline: {} })] })
      : new TextRun(o);
  });
}

const para = (children: (TextRun | ExternalHyperlink)[]) =>
  new Paragraph({ spacing: { before: 0, after: 0, ...SINGLE }, children });
const blank = () => para([new TextRun({ text: "", font: "Calibri", size: half(11) })]);

export function storyParagraphs(input: StoryDocInput): Paragraph[] {
  const out: Paragraph[] = [];
  const title = smart(storyTitle(input));
  const i = title.indexOf(" - ");
  out.push(para(i >= 0
    ? [
        new TextRun({ text: title.slice(0, i + 3), font: "Calibri", size: half(14), bold: true, color: BLACK }),
        new TextRun({ text: title.slice(i + 3), font: "Aptos", size: half(12), bold: true, color: BLACK }),
      ]
    : [new TextRun({ text: title, font: "Calibri", size: half(14), bold: true, color: BLACK })]));
  out.push(blank()); // extra lege regel na de titel, zoals in de huisopmaak

  let needBlank = true;
  for (const b of storyBlocks(input.story)) {
    if (needBlank) out.push(blank());
    if (b.kind === "kop") {
      out.push(para(runs(b.text, { bold: true })));
      needBlank = false; // kop staat direct boven de tekst
    } else if (b.kind === "quote") {
      out.push(para(runs(b.text, { italics: true })));
      needBlank = true;
    } else {
      out.push(para(runs(b.text)));
      needBlank = true;
    }
  }
  return out;
}

export async function buildStoryDocx(input: StoryDocInput): Promise<Blob> {
  const doc = new Document({
    creator: "Ondernemersverhalen-dashboard",
    title: storyTitle(input),
    styles: { default: { document: { run: { font: "Calibri", size: half(11), color: BLACK } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
          margin: { top: 1429, bottom: 1955, left: 1334, right: 1314, header: 0, footer: 0 },
        },
      },
      children: [...storyParagraphs(input), ...interviewParagraphs(input, true)],
    }],
  });
  return Packer.toBlob(doc);
}
