#!/usr/bin/env python3
"""Poortwachter: weigert export zolang de verplichte stappen niet aantoonbaar zijn uitgevoerd.
Gebruik: gate.py <werkmap> <slug>

Controleert voor <slug>:
- interview, notities, v1, roast en v2 bestaan;
- notities bevatten ruggengraat, menselijk zinnetje, eigen woorden, vorm, bewust weggelaten
  en publicatievoorkeuren;
- roast bevat genoeg kritiekpunten, verbanden, parafrases, feitencontrole, volledige naam en
  een plan voor v2; de bronzinnen in de feitencontrole staan echt in het interview;
- v2 is geen patch van v1 (boven 90% overlap: geweigerd; 80 tot 90%: alleen met
  'Behouden'-punten in het plan voor v2);
- elke quote in v2 staat (vrijwel) letterlijk in het interview;
- namen die volgens de publicatievoorkeuren niet genoemd mogen worden, staan niet in v2;
- check.py geeft geen FOUT, en batch-check.md bestaat en is ingevuld.

Een dun interview (notities bevatten de regel 'dun interview: ja' met reden) verlaagt de
ondergrenzen voor eigen woorden en lengte van v1, verder niets."""
import sys, os, re, subprocess, difflib, unicodedata

QUOTE_RE = r"[\"“”]([^\"“”]+)[\"“”]"


def words(t): return re.findall(r"\w+", t.lower())
def fail(msg): print("GATE GEFAALD: " + msg); sys.exit(1)


def norm_tokens(t):
    t = unicodedata.normalize("NFKC", t).lower()
    t = t.replace("’", "'").replace("‘", "'")
    return re.findall(r"[\w']+", t)


NEGATIE = {"niet", "geen", "nooit", "niets", "niemand", "nergens", "not", "no", "never", "nothing", "nobody", "don't", "didn't", "isn't", "wasn't", "can't", "won't"}


def best_match(fragment, source_tokens, met_venster=False):
    """Hoogste overeenkomst (0..1) tussen fragment en een stuk uit de bron. Vergelijkt per woord en,
    voor de beste kandidaten, per letter, zodat gecorrigeerde spelling ('wordt je om dat' ->
    'word je omdat') niet als verzonnen telt, maar een herschreven zin wel."""
    q = norm_tokens(fragment)
    if not q: return 1.0
    n, kandidaten = len(q), []
    for size in range(max(1, n - 2), n + 3):
        for i in range(0, max(1, len(source_tokens) - size + 1)):
            win = source_tokens[i:i + size]
            sm = difflib.SequenceMatcher(None, q, win)
            if sm.quick_ratio() < 0.5: continue
            kandidaten.append((sm.ratio(), win))
    if not kandidaten: return (0.0, []) if met_venster else 0.0
    kandidaten.sort(key=lambda k: -k[0])
    best, best_win = kandidaten[0]
    qs = " ".join(q)
    for _, win in kandidaten[:8]:
        r = difflib.SequenceMatcher(None, qs, " ".join(win)).ratio()
        if r > best: best, best_win = r, win
    return (best, best_win) if met_venster else best


def negatie_klopt(fragment, source_tokens):
    """Een quote met een ontkenning erbij of eraf ('nu pas echt' -> 'nog niet echt') lijkt letterlijk,
    maar zegt het omgekeerde."""
    _, win = best_match(fragment, source_tokens, met_venster=True)
    tel = lambda toks: sum(1 for t in toks if t in NEGATIE)
    return tel(norm_tokens(fragment)) == tel(win)


def sectie(tekst, kop):
    """Tekst onder een kop (markdown-kop of regel die met de kop begint) tot de volgende kop."""
    m = re.search(r"^[#*\s]*" + kop + r"[^\n]*\n(.*?)(?=^\s*#{1,6}\s|\Z)", tekst, re.I | re.S | re.M)
    return m.group(1) if m else None


def lijst(tekst):
    return [l for l in (tekst or "").splitlines() if re.match(r"\s*([-*]|\d+[.)])\s+\S", l)]


def main():
    if len(sys.argv) < 3: fail("gebruik: gate.py <werkmap> <slug>")
    w, slug = sys.argv[1], sys.argv[2]
    p = lambda s: os.path.join(w, f"{slug}-{s}.md")
    for s in ("interview", "notities", "v1", "roast", "v2"):
        if not os.path.isfile(p(s)):
            fail(f"{p(s)} ontbreekt. Alle stappen zijn verplicht: interview, notities, v1, roast, v2.")
    iv, n, v1, r, v2 = (open(p(s), encoding="utf-8").read() for s in ("interview", "notities", "v1", "roast", "v2"))
    bron = norm_tokens(iv)
    if len(bron) < 80: fail("interviewbestand is (vrijwel) leeg; sla dit interview over en meld het")

    # notities
    nl = n.lower()
    if "dit verhaal gaat over" not in nl: fail("notities: ruggengraat ('Dit verhaal gaat over...') ontbreekt")
    for kop in ("menselijk", "eigen woorden", "vorm", "weggelaten", "publicatievoorkeuren"):
        if kop not in nl:
            extra = {"weggelaten": " Voeg een kop 'Bewust weggelaten' toe: wat interessant was maar niet in het verhaal komt, en waarom.",
                     "publicatievoorkeuren": " Voeg een kop 'Publicatievoorkeuren' toe met per regel 'niet noemen: <naam>' of 'geen'."}.get(kop, "")
            fail(f"notities: onderdeel '{kop}' ontbreekt.{extra}")
    dun = re.search(r"dun interview\s*:\s*ja", nl) is not None
    min_ew, min_v1 = (4, 120) if dun else (8, 250)
    ew = sectie(n, r"[^\n]*eigen woorden")
    if len(lijst(ew)) < min_ew:
        fail(f"notities: lijst 'eigen woorden' heeft minder dan {min_ew} items"
             + ("" if dun else " (is het interview echt dun? zet dan 'dun interview: ja' met reden in de notities)"))
    if len(lijst(sectie(n, r"[^\n]*weggelaten"))) < (1 if dun else 2):
        fail("notities: 'Bewust weggelaten' noemt te weinig punten. Wat uit het interview laat je liggen, en waarom?")

    # publicatievoorkeuren: namen die niet genoemd mogen worden
    pv = sectie(n, r"[^\n]*publicatievoorkeuren") or ""
    verboden_namen = [x.strip(" .*`") for x in re.findall(r"niet noemen\s*:\s*([^\n]+)", pv, re.I)]
    for naam in verboden_namen:
        if not naam or naam.lower() in ("geen", "-"): continue
        varianten = [naam] + ([naam.split()[0]] if len(naam.split()) > 1 else [])
        if any(re.search(r"\b" + re.escape(v) + r"\b", v2, re.I) for v in varianten):
            fail(f"'{naam}' staat in v2, maar mag volgens de publicatievoorkeuren niet genoemd worden (ook niet in de titel)")

    # v1 / v2
    if len(words(v1)) < min_v1: fail("v1 is te kort om een echte eerste versie te zijn")
    ratio = difflib.SequenceMatcher(None, words(v1), words(v2), autojunk=False).ratio()

    # roast
    rl = r.lower()
    for kop, uitleg in (("verband", "verbanden, motivaties, toonobservaties"), ("parafrase", "parafrases naast de bron"),
                        ("feitencontrole", "feitencontrole"), ("volledige naam", "volledige naam"),
                        ("plan voor v2", "plan voor v2 (wat verandert, wat blijft en waarom)")):
        if kop not in rl: fail(f"roast: onderdeel '{uitleg}' ontbreekt")
    fc = sectie(r, r"[^\n]*feitencontrole") or ""
    buiten_fc = r.replace(fc, "")
    if len(lijst(buiten_fc)) < 8:
        fail(f"roast heeft {len(lijst(buiten_fc))} punten buiten de feitencontrole; minimaal 8 (kritiek op v1 plus de vaste vragen)")
    fc_regels = [l for l in lijst(fc)]
    geverifieerd, fout_bron = 0, []
    for l in fc_regels:
        frags = [q for q in re.findall(QUOTE_RE, l) if len(norm_tokens(q)) >= 4]
        if not frags: continue
        # op de regel staat het feit en de exacte bronzin; minstens één citaat moet uit het interview komen
        if any(best_match(f, bron) >= 0.85 for f in frags): geverifieerd += 1
        else: fout_bron.append(max(frags, key=len)[:80])
    if fout_bron:
        fail("feitencontrole: deze 'bronzinnen' staan niet in het interview: " + " | ".join(fout_bron)
             + ". Zoek de echte zin op en controleer het feit opnieuw.")
    if geverifieerd < 5:
        fail(f"feitencontrole: {geverifieerd} regels met een exacte bronzin tussen aanhalingstekens; minimaal 5 (feit + \"letterlijke zin uit het interview\")")

    if ratio > 0.9: fail(f"v2 lijkt {ratio:.0%} op v1: dit is gepatcht, niet herschreven")
    if ratio > 0.8:
        plan = sectie(r, r"[^\n]*plan voor v2") or ""
        if "behouden" not in plan.lower() or len(lijst(plan)) < 3:
            fail(f"v2 lijkt {ratio:.0%} op v1. Dat mag alleen als het plan voor v2 onder 'Behouden' noemt welke passages bewust blijven en waarom, en elk kritiekpunt uit de roast is opgelost.")

    # quotes in v2 moeten uit het interview komen
    verdacht = []
    for q in re.findall(QUOTE_RE, v2):
        for deel in re.split(r"\s*(?:…|\.\.\.|\[[^\]]*\])\s*", q):
            if len(norm_tokens(deel)) < 4: continue
            if best_match(deel, bron) < 0.85: verdacht.append(deel[:80])
            elif not negatie_klopt(deel, bron): verdacht.append(deel[:80] + " (ontkenning wijkt af van de bron)")
    if verdacht:
        fail("deze quotes staan niet (vrijwel) letterlijk in het interview: " + " | ".join(verdacht)
             + ". Een quote is wat de ondernemer schreef, met hoogstens gecorrigeerde spelling. Parafraseer anders zonder aanhalingstekens.")

    # volgorde in tijd: v1 < roast < v2
    if not (os.path.getmtime(p("v1")) <= os.path.getmtime(p("roast")) <= os.path.getmtime(p("v2"))):
        fail("volgorde klopt niet: v1 moet voor de roast geschreven zijn en de roast voor v2")

    # check.py
    here = os.path.dirname(os.path.abspath(__file__))
    out = subprocess.run([sys.executable, os.path.join(here, "check.py"), p("v2")], capture_output=True, text=True)
    print(out.stdout)
    if "FOUT" in out.stdout or out.returncode != 0: fail("check.py meldt FOUT, los die eerst op")

    # batchcontrole
    bc = os.path.join(w, "batch-check.md")
    if not os.path.isfile(bc): fail("batch-check.md ontbreekt: draai batch.py en vul de batchcontrole in voordat je exporteert")
    b = open(bc, encoding="utf-8").read().lower()
    for kop in ("openingen", "kopjes", "alinea"):
        if kop not in b: fail(f"batch-check.md: onderdeel '{kop}' ontbreekt")
    if len(words(b)) < 60: fail("batch-check.md is te kort om een echte controle te zijn")
    print(f"GATE OK voor {slug}: alle verplichte stappen aantoonbaar uitgevoerd "
          f"(v1/v2-overlap {ratio:.0%}, {geverifieerd} feiten met bronzin, {'dun interview' if dun else 'volledig interview'}).")


main()
