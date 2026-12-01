#!/usr/bin/env python3
"""Poortwachter: weigert export zolang de verplichte stappen niet aantoonbaar zijn uitgevoerd.
Gebruik: gate.py <werkmap> <slug> [--batch]
Controleert voor <slug>: notities, v1, roast, v2 bestaan en zijn inhoudelijk compleet, v2 is geen patch van v1,
check.py geeft geen FOUT, en (batchcontrole) batch-check.md bestaat en is ingevuld."""
import sys, os, re, subprocess, difflib

def words(t): return re.findall(r"\w+", t.lower())
def fail(msg): print("GATE GEFAALD: " + msg); sys.exit(1)

def main():
    if len(sys.argv) < 3: fail("gebruik: gate.py <werkmap> <slug>")
    w, slug = sys.argv[1], sys.argv[2]
    p = lambda s: os.path.join(w, f"{slug}-{s}.md")
    for s in ("notities", "v1", "roast", "v2"):
        if not os.path.isfile(p(s)): fail(f"{p(s)} ontbreekt. Alle stappen zijn verplicht: notities, v1, roast, v2.")
    n, v1, r, v2 = (open(p(s), encoding="utf-8").read() for s in ("notities", "v1", "roast", "v2"))
    # notities
    if "dit verhaal gaat over" not in n.lower(): fail("notities: ruggengraat ('Dit verhaal gaat over...') ontbreekt")
    for kop in ("menselijk", "eigen woorden", "vorm"):
        if kop not in n.lower(): fail(f"notities: onderdeel '{kop}' ontbreekt")
    ew = re.search(r"eigen woorden(.*?)(?:\n#|\Z)", n, re.I | re.S)
    if not ew or len([l for l in ew.group(1).splitlines() if l.strip().startswith(("-", "*", "1", "2", "3", "4", "5", "6", "7", "8", "9"))]) < 8:
        fail("notities: lijst 'eigen woorden' heeft minder dan 8 items")
    # v1 / v2
    if len(words(v1)) < 250: fail("v1 is te kort om een echte eerste versie te zijn")
    ratio = difflib.SequenceMatcher(None, words(v1), words(v2)).ratio()
    if ratio > 0.8: fail(f"v2 lijkt {ratio:.0%} op v1: dit is gepatcht, niet herschreven")
    # roast
    items = [l for l in r.splitlines() if re.match(r"\s*(\d+[.)]|-\s)", l)]
    if len(items) < 8: fail(f"roast heeft {len(items)} punten; minimaal 8 (minstens 5 problemen plus de verplichte vragen)")
    low = r.lower()
    for kop in ("feitencontrole", "verband", "volledige naam"):
        if kop not in low: fail(f"roast: onderdeel '{kop}' ontbreekt")
    fc = re.search(r"feitencontrole(.*?)(?:\n## |\Z)", r, re.I | re.S)
    if not fc or len([l for l in fc.group(1).splitlines() if l.strip().startswith(("-", "*"))]) < 5:
        fail("roast: feitencontrole bevat minder dan 5 regels (feit + exacte bronzin)")
    # volgorde in tijd: v1 < roast < v2
    if not (os.path.getmtime(p("v1")) <= os.path.getmtime(p("roast")) <= os.path.getmtime(p("v2"))):
        fail("volgorde klopt niet: v1 moet voor de roast geschreven zijn en de roast voor v2")
    # check.py
    here = os.path.dirname(os.path.abspath(__file__))
    out = subprocess.run([sys.executable, os.path.join(here, "check.py"), p("v2")], capture_output=True, text=True)
    print(out.stdout)
    if "FOUT" in out.stdout or out.returncode not in (0,): fail("check.py meldt FOUT, los die eerst op")
    # batchcontrole
    bc = os.path.join(w, "batch-check.md")
    if not os.path.isfile(bc): fail("batch-check.md ontbreekt: draai batch.py en vul de batchcontrole in voordat je exporteert")
    b = open(bc, encoding="utf-8").read().lower()
    for kop in ("openingen", "kopjes", "alinea"):
        if kop not in b: fail(f"batch-check.md: onderdeel '{kop}' ontbreekt")
    if len(words(b)) < 60: fail("batch-check.md is te kort om een echte controle te zijn")
    print(f"GATE OK voor {slug}: alle verplichte stappen aantoonbaar uitgevoerd (v1/v2-overlap {ratio:.0%}).")

main()
