/**
 * Interview (vragenlijst): officiële vragen, titel/bestandsnaam, markdown → tekstdelen,
 * en het verdelen van geplakte tekst over de vragen van het merk (Firm24: 16, Ligo: 17).
 * Wordt gedeeld door de Interview-tab, de PDF- en de Word-bouwer.
 */

import type { Brand } from "./types";

export const QUESTIONS_NL = [
  "Wat is/zijn de naam/namen (voor- & achternaam) van de oprichters van de onderneming? Bij meerdere namen ook alle namen toevoegen aan het verhaal?",
  "Wat is de naam van de onderneming? (+ link van de website)",
  "Zou je in het kort de belangrijkste activiteiten van de onderneming willen omschrijven?",
  "Hoe zijn jullie/ben jij op het idee gekomen om de onderneming te beginnen?",
  "Was ondernemen altijd al iets wat je wilde doen? Hoe heb je deze stap durven nemen?",
  "Wat vind je van het ondernemen tot nu toe?",
  "Hoe kan je jouw sociale leven combineren met het ondernemen?",
  "Heb je nog getwijfeld tussen een bepaalde rechtsvorm?",
  "Hoe heb je je voorbereid op je start als ondernemer?",
  "Hoe ging dat in het begin? Zelf geïnvesteerd? Wat waren valkuilen/blunders/verkeerde investeringen? Wat heb je daarvan geleerd?",
  "Is er veel concurrentie in jouw branche? Hoe zorg je dat je opvalt en hoe onderscheid je je?",
  "Klantenbinding creëren, hoe doe je dat?",
  "Wat is het beste advies dat je ooit kreeg?",
  "Wat is je doel voor de toekomst? Hoe zie je de toekomst van je BV? Heb je ambitie om nog meer eigen bedrijven te beginnen?",
  "Heb je nog gouden tips voor (startende) ondernemers?",
  "Is er nog iets wat iedereen zou moeten weten over jou, je onderneming of ondernemen in het algemeen, dat nog niet aan bod is gekomen?",
];

export const QUESTIONS_EN = [
  "What is/are the first and last name(s) of the founder(s) of the company?",
  "What is the name of the company? (+ link to the website)",
  "Can you briefly describe the main activities of your business?",
  "How did you come up with the idea to start your business?",
  "Was entrepreneurship always a goal for you? How did you take that leap?",
  "What are your thoughts on entrepreneurship so far?",
  "How do you balance your social life with entrepreneurship?",
  "Did you hesitate between choosing a specific legal structure for your business?",
  "How did you prepare for starting as an entrepreneur?",
  "How were the initial stages? Did you invest personally? Any pitfalls/blunders/wrong investments? What did you learn from them?",
  "Is there a lot of competition in your field? How do you stand out and differentiate yourself?",
  "How do you create customer loyalty?",
  "What's the best piece of advice you've ever received?",
  "What are your future goals? How do you see the future of your company? Do you have ambitions to start more businesses?",
  "Any golden tips for (aspiring) entrepreneurs?",
  "Is there anything else everyone should know about you, your business, or entrepreneurship in general that hasn't been covered yet?",
];

/** Ligo heeft een eigen vragenlijst (17 vragen); Firm24 houdt de 16 vragen hierboven. */
export const QUESTIONS_LIGO_NL = [
  "Wat is je naam? En die van je compagnon(s), als je die hebt.",
  "Hoe heet je bedrijf en wat doe je? Leg het uit alsof je het aan een vriend vertelt.",
  "Hoe ziet een gewone werkdag er bij jou uit?",
  "Is dit je eerste bedrijf, of heb je er al meer gehad?",
  "Wanneer dacht je: nu ga ik een BV regelen?",
  "Wat zeiden de mensen om je heen?",
  "Wat was tot nu toe het lastigste moment? En wat deed je toen?",
  "Wat liep anders dan je had verwacht?",
  "Wat zou je nu anders doen?",
  "Wat was je eerste grote klant of opdracht?",
  "Heeft je BV, een contract of een goede afspraak je ooit uit de brand geholpen?",
  "Welk cijfer laat zien hoe het nu gaat? Mogen we dat noemen?",
  "Wat is je volgende doel?",
  "Als je een jaar terug kon, wat zou je jezelf dan vertellen?",
  "Wanneer dacht je voor het laatst: hierom doe ik dit?",
  "Is er iets dat je liever niet in het verhaal ziet?",
  "Mogen we je later vragen het verhaal op je eigen LinkedIn te delen?",
];

export const QUESTIONS_LIGO_EN = [
  "What is your name? And the name(s) of your business partner(s), if you have any.",
  "What is your company called and what do you do? Explain it as if you were telling a friend.",
  "What does a normal working day look like for you?",
  "Is this your first company, or have you had others before?",
  "When did you think: now I'm going to set up a BV?",
  "What did the people around you say?",
  "What has been the hardest moment so far? And what did you do then?",
  "What turned out differently than you had expected?",
  "What would you do differently now?",
  "What was your first big client or project?",
  "Has your BV, a contract or a good agreement ever got you out of trouble?",
  "Which number shows how things are going now? May we mention it?",
  "What is your next goal?",
  "If you could go back a year, what would you tell yourself?",
  "When did you last think: this is why I do this?",
  "Is there anything you would rather not see in the story?",
  "May we ask you later to share the story on your own LinkedIn?",
];

export type Lang = "nl" | "en";

/** De officiële vragen voor dit merk, in deze taal. */
export const questionsFor = (lang: Lang, brand: Brand = "firm24") =>
  brand === "ligo"
    ? (lang === "en" ? QUESTIONS_LIGO_EN : QUESTIONS_LIGO_NL)
    : (lang === "en" ? QUESTIONS_EN : QUESTIONS_NL);

/** Aantal vragen van dit merk: Firm24 16, Ligo 17. */
export const questionCount = (brand: Brand = "firm24") => questionsFor("nl", brand).length;

/** Hoogste vraagnummer over alle merken; gelijk aan de check op interview_answers.nr (migratie 0010). */
export const MAX_QUESTIONS = Math.max(questionCount("firm24"), questionCount("ligo"));

export interface InterviewDocInput {
  lang: Lang;
  /** Bepaalt de vragenlijst; zonder merk geldt die van Firm24. */
  brand?: Brand;
  company: string;
  names: string[];
  /** Eén antwoord per vraag als markdown, index 0 = vraag 1 */
  answers: string[];
}

export function interviewTitle({ lang, company, names }: Pick<InterviewDocInput, "lang" | "company" | "names">) {
  const prefix = lang === "en" ? "Entrepreneur Story Interview Questions" : "Interview vragen Ondernemersverhaal";
  const who = names.filter(Boolean).join(" & ");
  return `${prefix} ${company}${who ? ` - ${who}` : ""}`.replace(/\s+/g, " ").trim();
}

export function interviewFileName(input: Pick<InterviewDocInput, "lang" | "company" | "names">, ext: "pdf" | "docx") {
  // tekens die niet in bestandsnamen mogen vervangen; de rest letterlijk
  return `${interviewTitle(input).replace(/[\\/:*?"<>|]+/g, "-")}.${ext}`;
}

// ---------- markdown → tekstdelen ----------

export interface Run { text: string; bold?: boolean; italic?: boolean; link?: string }

/** Antwoord (markdown) → alinea's. Lege regel = nieuwe alinea; enkele regelafbreking binnen een alinea = spatie. */
export function toParagraphs(md: string): string[] {
  const paras = (md ?? "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
  return paras.length ? paras : ["-"];
}

const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|(\bwww\.[^\s<>()]+[^\s<>().,;:!?'"])/g;

/** Eén alinea → tekstdelen met vet/cursief/link. */
export function toRuns(para: string): Run[] {
  const out: Run[] = [];
  // eerst vet/cursief opsplitsen, daarna binnen elk stuk links herkennen
  const styleRe = /\*\*([\s\S]+?)\*\*|\*([^*\s][\s\S]*?)\*/g;
  let last = 0;
  const pushText = (text: string, bold?: boolean, italic?: boolean) => {
    let l = 0; let m: RegExpExecArray | null;
    LINK_RE.lastIndex = 0;
    while ((m = LINK_RE.exec(text))) {
      if (m.index > l) out.push({ text: text.slice(l, m.index), bold, italic });
      if (m[1]) out.push({ text: m[1], link: m[2], bold, italic });
      else { const u = m[3] ?? m[4]; out.push({ text: u, link: u.startsWith("http") ? u : `https://${u}`, bold, italic }); }
      l = m.index + m[0].length;
    }
    if (l < text.length) out.push({ text: text.slice(l), bold, italic });
  };
  let m: RegExpExecArray | null;
  while ((m = styleRe.exec(para))) {
    if (m.index > last) pushText(para.slice(last, m.index));
    if (m[1] !== undefined) pushText(m[1], true, false); else pushText(m[2], false, true);
    last = m.index + m[0].length;
  }
  if (last < para.length) pushText(para.slice(last));
  return out.filter((r) => r.text.length);
}

// ---------- geplakte tekst verdelen ----------

/**
 * Herstelt PDF-afbrekingen: regels midden in een zin weer aan elkaar, lege regels blijven alinea-grenzen.
 * Herstelt ook een ontbrekende spatie tussen zinnen ("ruimte.Het" → "ruimte. Het"). Verder niets veranderen.
 */
export function cleanAnswer(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[ \t]+$/g, ""));
  const paras: string[] = [];
  let cur = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { if (cur) { paras.push(cur); cur = ""; } continue; }
    if (!cur) { cur = line; continue; }
    // doorgaande zin (vorige regel eindigt niet op leesteken) → aan elkaar; anders nieuwe alinea
    const ends = /[.!?:;"”)]$/.test(cur);
    const listItem = /^([-•*]|\d+[.)])\s/.test(line);
    if (!ends && !listItem) cur += (cur.endsWith("-") && /^[a-zà-ÿ]/.test(line) ? "" : " ") + line;
    else { paras.push(cur); cur = line; }
  }
  if (cur) paras.push(cur);
  return paras
    .map((p) => p.replace(/([a-zà-ÿ]{2})\.([A-Z][a-zà-ÿ])/g, "$1. $2"))
    .join("\n\n");
}

/** Normaliseert tekst voor het vergelijken van vragen. */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Verdeelt geplakte tekst over de vragen van het merk. Werkt met:
 * - vragen + antwoorden ("1. Wat is ...?" gevolgd door het antwoord), ook als de vraag is ingekort
 * - alleen genummerde antwoorden ("1. Jan Jansen")
 * De officiële vraagtekst wordt altijd los gebruikt; hier halen we alleen de antwoorden eruit.
 */
export function splitPasted(text: string, lang: Lang, brand: Brand = "firm24"): { answers: string[]; found: number } {
  const count = questionCount(brand);
  const qs = questionsFor(lang, brand);
  const qsOther = questionsFor(lang === "en" ? "nl" : "en", brand);
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const markers: { nr: number; line: number; rest: string }[] = [];
  let expect = 1;
  lines.forEach((l, i) => {
    const m = l.match(/^\s*(?:vraag\s*|question\s*)?(\d{1,2})\s*[.):\-]\s*(.*)$/i);
    if (m && Number(m[1]) === expect && expect <= count) { markers.push({ nr: expect, line: i, rest: m[2] }); expect++; }
  });
  const answers = Array<string>(count).fill("");
  if (!markers.length) return { answers, found: 0 };
  markers.forEach((mk, idx) => {
    const end = idx + 1 < markers.length ? markers[idx + 1].line : lines.length;
    let body = [mk.rest, ...lines.slice(mk.line + 1, end)].join("\n");
    // vraagtekst weghalen als die erin staat (ook ingekort): het langste begin tot een "?"
    // dat voor minstens 60% uit woorden van de officiële vraag bestaat
    const q = norm(qs[mk.nr - 1] ?? "") + " " + norm(qsOther[mk.nr - 1] ?? "");
    const head = body.slice(0, 400);
    const qPos = [...head.matchAll(/\?/g)].map((x) => x.index!).reverse();
    for (const pos of qPos) {
      const words = norm(head.slice(0, pos + 1)).split(" ").filter((w) => w.length > 3);
      const hits = words.filter((w) => q.includes(w)).length;
      if (words.length && hits / words.length >= 0.6) { body = body.slice(pos + 1); break; }
    }
    // rest van de vraagregel na het "?" (bijv. "(+ link van de website)") ook weghalen als die bij de vraag hoort
    const nl = body.indexOf("\n");
    const firstLine = nl >= 0 ? body.slice(0, nl) : body;
    const flWords = norm(firstLine).split(" ").filter((w) => w.length > 2);
    if (nl >= 0 && flWords.length && flWords.filter((w) => q.includes(w)).length / flWords.length >= 0.6) body = body.slice(nl + 1);
    // groet/handtekening aan het eind van het laatste antwoord weghalen
    if (idx === markers.length - 1) {
      const cut = body.search(/\n\s*(met vriendelijke groet|vriendelijke groet|met groet|groet(en|jes)?|hartelijke groet|mvg|kind regards|best regards|regards|cheers)\b/i);
      if (cut >= 0) body = body.slice(0, cut);
    }
    answers[mk.nr - 1] = cleanAnswer(body);
  });
  return { answers, found: markers.length };
}
