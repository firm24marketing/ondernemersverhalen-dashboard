import { Document, Font, Link, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { interviewTitle, questionsFor, toParagraphs, toRuns, type InterviewDocInput } from "./interview";

/**
 * Interview-PDF in de vaste huisopmaak:
 * Letter, staand · marges boven 2,52 / onder 3,45 / links 2,35 / rechts 2,32 cm · Carlito (= Calibri-maten)
 * Titel 14 pt vet + 10 pt erna · lege regel 11 pt · vraag 12 pt vet (12 pt ervoor, vraag 1 niet)
 * · antwoord 12 pt, elke alinea 12 pt ervoor · links #1155CC onderstreept · leeg antwoord "-".
 */

const CM = 72 / 2.54;
/** Enkele regelafstand zoals Word die voor Calibri/Carlito hanteert (ascent + descent + line gap). Per tekststijl zetten, niet op de pagina. */
const SINGLE = 1.2207;
let registered = "";

export function registerInterviewFonts(base: string) {
  if (registered === base) return;
  Font.register({
    family: "Carlito",
    fonts: [
      { src: `${base}/Carlito-Regular.ttf` },
      { src: `${base}/Carlito-Bold.ttf`, fontWeight: "bold" },
      { src: `${base}/Carlito-Italic.ttf`, fontStyle: "italic" },
      { src: `${base}/Carlito-BoldItalic.ttf`, fontWeight: "bold", fontStyle: "italic" },
    ],
  });
  // geen automatische woordafbreking: woorden blijven heel, zoals in Word
  Font.registerHyphenationCallback((word) => [word]);
  registered = base;
}

const s = StyleSheet.create({
  page: {
    fontFamily: "Carlito", color: "#000000", fontSize: 12,
    paddingTop: 2.52 * CM, paddingBottom: 3.45 * CM, paddingLeft: 2.35 * CM, paddingRight: 2.32 * CM,
  },
  title: { fontSize: 14, lineHeight: SINGLE, fontWeight: "bold", marginBottom: 10 },
  blank: { fontSize: 11, lineHeight: SINGLE },
  question: { fontSize: 12, lineHeight: SINGLE, fontWeight: "bold" },
  answer: { fontSize: 12, lineHeight: SINGLE, marginTop: 12 },
  link: { color: "#1155CC", textDecoration: "underline" },
});

function Para({ text, style }: { text: string; style: typeof s.answer }) {
  return (
    <Text style={style}>
      {toRuns(text).map((r, i) => {
        const st = { fontWeight: r.bold ? ("bold" as const) : undefined, fontStyle: r.italic ? ("italic" as const) : undefined };
        return r.link
          ? <Link key={i} src={r.link} style={{ ...s.link, ...st }}>{r.text}</Link>
          : <Text key={i} style={st}>{r.text}</Text>;
      })}
    </Text>
  );
}

/** Interviewdeel. `breakBefore` zet het op een nieuwe pagina (voor later: verhaal bovenaan, interview erna). */
export function InterviewSection({ input, breakBefore = false }: { input: InterviewDocInput; breakBefore?: boolean }) {
  const qs = questionsFor(input.lang, input.brand);
  return (
    <View break={breakBefore}>
      <Text style={s.title}>{interviewTitle(input)}</Text>
      <Text style={s.blank}> </Text>
      {qs.map((q, i) => (
        <View key={i}>
          <Text style={{ ...s.question, marginTop: i === 0 ? 0 : 12 }}>{`${i + 1}. ${q}`}</Text>
          {toParagraphs(input.answers[i] ?? "").map((p, j) => <Para key={j} text={p} style={s.answer} />)}
        </View>
      ))}
    </View>
  );
}

export function InterviewDocument({ input, before }: { input: InterviewDocInput; before?: ReactNode }) {
  return (
    <Document title={interviewTitle(input)} author="Ondernemersverhalen-dashboard" creator="Ondernemersverhalen-dashboard" producer="Ondernemersverhalen-dashboard">
      <Page size="LETTER" orientation="portrait" style={s.page}>
        {before}
        <InterviewSection input={input} breakBefore={!!before} />
      </Page>
    </Document>
  );
}
