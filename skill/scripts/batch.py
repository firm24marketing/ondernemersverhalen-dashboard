#!/usr/bin/env python3
"""Laatste stap vóór export: zet titels, openingen, kopjes en alinea-aantallen van alle v2-bestanden onder elkaar
en signaleert herhaling binnen de batch. Gebruik: batch.py <werkmap> <slug> [<slug> ...]
Schrijf daarna zelf batch-check.md (kopjes: Openingen, Kopjes, Alinea's) met je beoordeling en eventuele herschrijvingen."""
import sys, os, re
w, slugs = sys.argv[1], sys.argv[2:]
pat_die = re.compile(r"^(de|het|een)\s+\w+\s+(die|dat)\b", re.I)
pat_en = re.compile(r"^\S+(\s+\S+)?\s+en\s+\S+", re.I)
alle = []
for s in slugs:
    t = open(os.path.join(w, f"{s}-v2.md"), encoding="utf-8").read().splitlines()
    print(f"\n=== {s}\n{t[0]}")
    body = [l for l in t[1:] if l.strip()]
    print("OPENING:", body[0][:240])
    heads, counts, cur = [], [], None
    for l in t[1:]:
        if l.startswith("## "):
            heads.append(l[3:]); counts.append(0); cur = True
        elif l.strip() and cur: counts[-1] += 1
    print("KOPPEN:", heads); print("ALINEA'S PER SECTIE:", counts)
    for h in heads: alle.append((s, h))
print("\n--- SIGNALEN")
for s, h in alle:
    if pat_die.match(h): print(f"[{s}] kop 'De/Het X die/dat Y': {h}")
    if pat_en.match(h): print(f"[{s}] kop 'X en Y': {h}")
start = [open(os.path.join(w, f"{s}-v2.md"), encoding="utf-8").read().split("\n\n")[1][:1] for s in slugs]
quotes = sum(1 for s in slugs if open(os.path.join(w, f"{s}-v2.md"), encoding="utf-8").read().split("\n\n")[1].lstrip().startswith(('"', "“")))
print(f"openen met een quote: {quotes} van {len(slugs)} (max 1 of 2 per batch)")
