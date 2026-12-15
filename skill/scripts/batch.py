#!/usr/bin/env python3
"""Laatste stap vóór export: zet titels, openingen, kopjes en alinea-aantallen van alle v2-bestanden onder elkaar
en signaleert herhaling binnen de batch. Gebruik: batch.py <werkmap> <slug> [<slug> ...]
Schrijf daarna zelf batch-check.md (kopjes: Openingen, Kopjes, Alinea's) met je beoordeling en eventuele herschrijvingen.
Het script geeft signalen; of twee verhalen te veel op elkaar lijken, beoordeel jij."""
import sys, os, re
w, slugs = sys.argv[1], sys.argv[2:]
pat_die = re.compile(r"^(de|het|een)\s+\w+\s+(die|dat)\b", re.I)
pat_en = re.compile(r"^\S+(\s+\S+)?\s+(en|and)\s+\S+", re.I)
alle, quote_openingen = [], 0
for s in slugs:
    t = open(os.path.join(w, f"{s}-v2.md"), encoding="utf-8").read().splitlines()
    titel = next((l for l in t if l.startswith("# ")), "(geen titel)")
    body = [l for l in t if l.strip() and not l.startswith("#")]
    opening = body[0] if body else ""
    print(f"\n=== {s}\n{titel}")
    print("OPENING:", opening[:240])
    if opening.lstrip().startswith(('"', "“")): quote_openingen += 1
    heads, counts = [], []
    for l in t:
        if l.startswith("## "):
            heads.append(l[3:]); counts.append(0)
        elif heads and l.strip() and not l.startswith("#"):
            counts[-1] += 1
    print("KOPPEN:", heads); print("ALINEA'S PER SECTIE:", counts)
    for h in heads: alle.append((s, h))
print("\n--- SIGNALEN")
for s, h in alle:
    if pat_die.match(h): print(f"[{s}] kop 'De/Het X die/dat Y': {h}")
    if pat_en.match(h): print(f"[{s}] kop 'X en Y': {h}")
print(f"openen met een quote: {quote_openingen} van {len(slugs)} (liefst niet meer dan 1 of 2 per batch)")
