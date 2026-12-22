import { Document, ExternalHyperlink, Packer, Paragraph, TextRun, LineRuleType, PageOrientation } from "docx";
import { interviewTitle, questionsFor, toParagraphs, toRuns, type InterviewDocInput } from "./interview";

/**
 * Interview als Word-bestand, zelfde opmaak als de PDF:
 * Letter staand, marges 2,52 / 3,45 / 2,35 / 2,32 cm, Calibri, enkele regelafstand, alles zwart en links uitgelijnd.
 */

const twip = (cm: number) => Math.round((cm / 2.54) * 1440);
const pt = (n: number) => n * 20; // spatiëring in twips
const half = (n: number) => n * 2; // lettergrootte in halve punten
const SINGLE = { line: 240, lineRule: LineRuleType.AUTO };
const BLACK = "000000";

function runs(text: string, size: number) {
  return toRuns(text).map((r) => {
    const opts = { text: r.text, font: "Calibri", size: half(size), bold: r.bold, italics: r.italic, color: BLACK };
    return r.link
      ? new ExternalHyperlink({ link: r.link, children: [new TextRun({ ...opts, color: "1155CC", underline: {} })] })
      : new TextRun(opts);
  });
}

export function interviewParagraphs(input: InterviewDocInput, pageBreakBefore = false): Paragraph[] {
  const out: Paragraph[] = [];
  out.push(new Paragraph({
    pageBreakBefore,
    spacing: { before: 0, after: pt(10), ...SINGLE },
    children: [new TextRun({ text: interviewTitle(input), font: "Calibri", size: half(14), bold: true, color: BLACK })],
  }));
  out.push(new Paragraph({ spacing: { before: 0, after: 0, ...SINGLE }, children: [new TextRun({ text: "", font: "Calibri", size: half(11) })] }));
  questionsFor(input.lang, input.brand).forEach((q, i) => {
    out.push(new Paragraph({
      spacing: { before: i === 0 ? 0 : pt(12), after: 0, ...SINGLE },
      children: [new TextRun({ text: `${i + 1}. ${q}`, font: "Calibri", size: half(12), bold: true, color: BLACK })],
    }));
    for (const p of toParagraphs(input.answers[i] ?? "")) {
      out.push(new Paragraph({ spacing: { before: pt(12), after: 0, ...SINGLE }, children: runs(p, 12) }));
    }
  });
  return out;
}

export async function buildInterviewDocx(input: InterviewDocInput): Promise<Blob> {
  const doc = new Document({
    creator: "Ondernemersverhalen-dashboard",
    title: interviewTitle(input),
    styles: { default: { document: { run: { font: "Calibri", size: half(11), color: BLACK } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
          margin: { top: twip(2.52), bottom: twip(3.45), left: twip(2.35), right: twip(2.32), header: 0, footer: 0 },
        },
      },
      children: interviewParagraphs(input),
    }],
  });
  return Packer.toBlob(doc);
}
