#!/usr/bin/env python3
"""
Mechanische controle van een ondernemersverhaal (markdown).

Gebruik:  python3 check.py verhaal.md

Het script vangt alleen wat een script kán vangen: em-dashes, verboden woorden,
kopjes met AI-patronen, lengte, aantal secties, aantal quotes, Firm24-vermeldingen
en secties van maar één alinea. Of het een verhaal is of een samenvatting,
kan alleen een lezer beoordelen.

Exitcode 1 bij harde fouten (em-dash, verboden woord, Firm24, kop-patroon, lengte),
exitcode 0 bij alleen waarschuwingen.
"""
import re
import sys

VERBODEN = [
    "navigeren", "landschap", "ecosysteem", "borgen", "slagvaardig",
    "impact maken", "impact creëren", "impact creeren", "het dna van",
    "in de volle breedte", "op de kaart zetten", "de sleutel ligt in",
    "dit vraagt om", "in een wereld waar", "innovatief", "innovatieve",
    "baanbrekend", "revolutionair", "toonaangevend",
]
RECLAME = {"innovatief", "innovatieve", "baanbrekend", "revolutionair", "toonaangevend"}
MAX_EEN_KEER = ["tegelijkertijd", "juist", "daarmee", "daarin", "daarvoor",
                "niet alleen", "en dat is precies", "dat maakt het"]


def main(path):
    text = open(path, encoding="utf-8").read()
    lines = text.split("\n")
    fouten, waarschuwingen = [], []

    # Em-dashes
    for i, l in enumerate(lines, 1):
        if "—" in l:
            fouten.append(f"regel {i}: em-dash (—)")

    # Firm24
    if re.search(r"firm\s?24", text, re.I):
        fouten.append("Firm24 wordt genoemd; dat mag nooit in het verhaal zelf")

    low = text.lower()
    # reclamewoorden mogen één keer in een quote; check ze alleen buiten aanhalingstekens
    buiten_quotes = re.sub(r'"[^"]*"', ' ', low)
    for w in VERBODEN:
        bron = buiten_quotes if w in RECLAME else low
        if re.search(r"\b" + re.escape(w) + r"\b", bron):
            fouten.append(f"verboden woord (buiten quotes): '{w}'" if w in RECLAME else f"verboden woord: '{w}'")
    for w in MAX_EEN_KEER:
        n = len(re.findall(r"\b" + re.escape(w) + r"\b", low))
        if n > 1:
            waarschuwingen.append(f"'{w}' komt {n}x voor (max 1x)")

    # Kopjes
    koppen = [(i, l[3:].strip()) for i, l in enumerate(lines, 1) if l.startswith("## ")]
    for i, k in koppen:
        kl = k.lower()
        if "," in k:
            fouten.append(f"regel {i}: kop met komma (tweedeling): '{k}'")
        if re.search(r"\bvan\b.*\bnaar\b", kl):
            fouten.append(f"regel {i}: kop met 'van X naar Y': '{k}'")
        if "tegenover" in kl or " vs " in kl:
            fouten.append(f"regel {i}: kop met tegenstelling: '{k}'")
        if '"' in k or "'" in k and k.count("'") >= 2:
            fouten.append(f"regel {i}: aanhalingstekens in kop: '{k}'")
        if kl in ("over het bedrijf", "toekomstplannen", "de start", "het begin",
                  "tot slot", "conclusie"):
            fouten.append(f"regel {i}: generieke kop: '{k}'")
        if re.match(r"^(bouwen|werken|groeien|leren|kiezen|zoeken)\b", kl):
            waarschuwingen.append(f"regel {i}: kop begint met abstract werkwoord: '{k}'")
    if koppen and koppen[-1][1].lower() != "de gouden tip":
        fouten.append("laatste kop is niet 'De gouden tip'")
    n_secties = len(koppen)
    if n_secties < 4 or n_secties > 6:
        waarschuwingen.append(f"{n_secties} secties (richtlijn 4 tot 6)")

    # Secties met maar één alinea
    body = text.split("\n## ")
    for blok in body[1:]:
        kop, _, rest = blok.partition("\n")
        alineas = [p for p in rest.split("\n\n") if p.strip() and not p.strip().startswith("*")]
        if kop.strip().lower() != "de gouden tip" and len(alineas) < 2:
            waarschuwingen.append(f"sectie '{kop.strip()}' heeft maar één alinea")
    if sum(1 for b in body[1:] if len([p for p in b.split("\n\n") if p.strip()]) <= 2) >= max(3, n_secties - 1):
        waarschuwingen.append("bijna elke sectie is één alinea: dit is waarschijnlijk een samenvatting")

    # Lengte (zonder titel en kopjes)
    prose = "\n".join(l for l in lines if not l.startswith("#"))
    n_woorden = len(prose.split())
    print(f"lengte: {n_woorden} woorden")
    if n_woorden > 850:
        fouten.append(f"{n_woorden} woorden (harde bovengrens: 850; dit is bijna altijd een teken dat de verteller te veel samenvat of herhaalt)")
    elif n_woorden < 500:
        waarschuwingen.append(f"{n_woorden} woorden (onder de richtlijn van 500 tot 850). Vul dit alleen aan met een wél genoemd, ongebruikt feit uit het interview. Nooit met verzonnen details om aan de lengte te komen: een kort en waar verhaal is beter dan een opgerekt verhaal.")
    elif n_woorden < 600 or n_woorden > 800:
        waarschuwingen.append(f"{n_woorden} woorden (richtlijn 600 tot 800; korter mag bij een dun interview)")

    # Quotes
    n_quotes = len([q for q in re.findall(r"\"([^\"]+)\"", text) if len(q.split()) >= 4])
    print(f"quotes: {n_quotes}")
    if n_quotes < 4:
        waarschuwingen.append(f"maar {n_quotes} quotes; de ondernemer komt te weinig aan het woord")
    if n_quotes > 10:
        waarschuwingen.append(f"{n_quotes} quotes; controleer of de verteller nog iets doet (richtlijn 6 tot 10, meer alleen bij de vorm 'ondernemer aan het woord')")

    # Opening
    opening = ""
    for l in lines:
        if l.startswith("# "):
            continue
        if l.startswith("## "):
            break
        if l.strip() and not l.strip().startswith("*"):
            opening = l.strip()
            break
    n_zinnen = len(re.findall(r"[.!?](\s|$)", opening))
    if n_zinnen > 3:
        fouten.append(f"opening heeft {n_zinnen} zinnen (max 3)")
    first_word = opening.split()[0] if opening else ""
    if first_word and first_word[0].isupper() and re.match(r"^[A-Z][a-z]+$", first_word) and first_word not in ("Op", "In", "Toen", "Er", "Het", "De", "Een", "Wie", "Wat", "Hoe", "Soms", "Elke", "Al", "Als", "Na", "Voor", "Bij", "Tot", "Sinds", "Ergens", "Steeds", "Bijna", "Binnen", "Maandenlang", "Jarenlang", "Zijn", "Haar", "Hun", "Ieder", "Elk", "Vijfhonderd", "Honderd", "Duizend", "Vijftien", "Twintig", "Dertig", "Veertig", "Vijftig", "Negenhonderd", "Achtenvijftig"):
        waarschuwingen.append(f"opening begint mogelijk met een naam: '{first_word}'")

    # Volledige naam moet minstens één keer in de lopende tekst staan
    titel_regel = next((l for l in lines if l.startswith("# ")), "")
    m = re.search(r"-\s*([^-]+)$", titel_regel.strip())
    if m:
        namen_deel = m.group(1).strip()
        # bij meerdere oprichters, elk os apart controleren
        for naam in re.split(r"\s*&\s*", namen_deel):
            woorden = naam.strip().split()
            if len(woorden) >= 2:
                achternaam = woorden[-1]
                body_zonder_titel = "\n".join(l for l in lines if not l.startswith("# "))
                volledige_naam = re.escape(naam.strip())
                if not re.search(volledige_naam, body_zonder_titel):
                    # val terug op los zoeken naar voornaam + achternaam ergens dicht bij elkaar
                    voornaam = woorden[0]
                    patroon = re.escape(voornaam) + r"\s+" + re.escape(achternaam)
                    if not re.search(patroon, body_zonder_titel):
                        fouten.append(f"volledige naam '{naam.strip()}' komt niet voluit voor in de lopende tekst (alleen in de titel)")

    for f in fouten:
        print("FOUT:", f)
    for w in waarschuwingen:
        print("LET OP:", w)
    if not fouten and not waarschuwingen:
        print("Geen mechanische problemen gevonden.")
    return 1 if fouten else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
