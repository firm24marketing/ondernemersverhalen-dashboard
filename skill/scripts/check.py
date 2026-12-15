#!/usr/bin/env python3
"""
Mechanische controle van een ondernemersverhaal (markdown).

Gebruik:  python3 check.py verhaal.md

Het script vangt alleen wat een script kán vangen: em-dashes, verboden woorden,
kopjes met AI-patronen, lengte, aantal secties, aantal quotes, Firm24-vermeldingen
en secties van maar één alinea. Of het een verhaal is of een samenvatting,
kan alleen een lezer beoordelen.

Taal: een titel die begint met "Entrepreneurial Story" is Engels. Dan is de laatste
kop "The golden tip" en worden de Nederlandse woordlijsten en kop-patronen niet
toegepast (die beoordeel je zelf).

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
# Vertellerstics: geen fout, wel een signaal (zie references/ai-patronen.md, "De verteller op de voorgrond")
VERTELLER = ["het tegendeel is waar", "dat klinkt eenvoudiger dan het is", "en precies daar",
             "maar daar bleef het niet bij", "dat bleek een keerpunt", "wat volgde was",
             "wie hem kent", "wie haar kent", "achter die keuze", "en dan is er nog",
             "een kleine keuze met grote gevolgen", "misschien wel zijn belangrijkste",
             "misschien wel haar belangrijkste", "het bracht ook iets anders"]
QUOTE_RE = r"[\"“”]([^\"“”]+)[\"“”]"
TIP = {"nl": "de gouden tip", "en": "the golden tip"}


def main(path):
    text = open(path, encoding="utf-8").read()
    lines = text.split("\n")
    fouten, waarschuwingen = [], []
    titel_regel = next((l for l in lines if l.startswith("# ")), "")
    taal = "en" if titel_regel[2:].strip().lower().startswith("entrepreneurial story") else "nl"
    tip = TIP[taal]
    print(f"taal: {taal}")

    # Em-dashes
    for i, l in enumerate(lines, 1):
        if "—" in l:
            fouten.append(f"regel {i}: em-dash (—)")

    # Firm24
    if re.search(r"firm\s?24", text, re.I):
        fouten.append("Firm24 wordt genoemd; dat mag nooit in het verhaal zelf")

    low = text.lower()
    buiten_quotes = re.sub(QUOTE_RE, " ", low)
    if taal == "nl":
        # reclamewoorden mogen in een quote; check ze alleen buiten aanhalingstekens
        for w in VERBODEN:
            bron = buiten_quotes if w in RECLAME else low
            if re.search(r"\b" + re.escape(w) + r"\b", bron):
                fouten.append(f"verboden woord (buiten quotes): '{w}'" if w in RECLAME else f"verboden woord: '{w}'")
        for w in MAX_EEN_KEER:
            n = len(re.findall(r"\b" + re.escape(w) + r"\b", buiten_quotes))
            if n > 1:
                waarschuwingen.append(f"'{w}' komt {n}x voor in de vertellerstekst (max 1x)")
        for w in VERTELLER:
            if w in buiten_quotes:
                waarschuwingen.append(f"vertellerstic: '{w}'. Zeg je hier iets, of laat je zien hoe slim de tekst is? Bij gewone informatie: zeg het direct.")

    # Kopjes
    koppen = [(i, l[3:].strip()) for i, l in enumerate(lines, 1) if l.startswith("## ")]
    for i, k in koppen:
        kl = k.lower()
        if "," in k:
            fouten.append(f"regel {i}: kop met komma (tweedeling): '{k}'")
        if re.search(r"[\"“”]", k) or k.count("'") >= 2:
            fouten.append(f"regel {i}: aanhalingstekens in kop: '{k}'")
        if taal == "nl":
            if re.search(r"\bvan\b.*\bnaar\b", kl):
                fouten.append(f"regel {i}: kop met 'van X naar Y': '{k}'")
            if "tegenover" in kl or " vs " in kl:
                fouten.append(f"regel {i}: kop met tegenstelling: '{k}'")
            if kl in ("over het bedrijf", "toekomstplannen", "de start", "het begin",
                      "tot slot", "conclusie"):
                fouten.append(f"regel {i}: generieke kop: '{k}'")
            if re.match(r"^(bouwen|werken|groeien|leren|kiezen|zoeken)\b", kl):
                waarschuwingen.append(f"regel {i}: kop begint met abstract werkwoord: '{k}'")
        else:
            if re.search(r"\bfrom\b.*\bto\b", kl):
                waarschuwingen.append(f"regel {i}: kop met 'from X to Y': '{k}'")
    if koppen and koppen[-1][1].lower() != tip:
        fouten.append(f"laatste kop is niet '{tip.capitalize()}'")
    n_secties = len(koppen)
    if n_secties < 4 or n_secties > 6:
        waarschuwingen.append(f"{n_secties} secties (richtlijn 4 tot 6; afwijken mag als de inhoud erom vraagt)")

    # Secties met maar één alinea (signaal, geen regel: een lange alinea kan precies goed zijn)
    body = text.split("\n## ")
    een_alinea = 0
    for blok in body[1:]:
        kop, _, rest = blok.partition("\n")
        alineas = [p for p in rest.split("\n\n") if p.strip() and not p.strip().startswith("*")]
        if kop.strip().lower() != tip and len(alineas) < 2:
            een_alinea += 1
    if een_alinea and een_alinea >= max(3, n_secties - 1):
        waarschuwingen.append("bijna elke sectie is één alinea: dit is waarschijnlijk een samenvatting van de vragenlijst")

    # Lengte (zonder titel en kopjes)
    prose = "\n".join(l for l in lines if not l.startswith("#"))
    n_woorden = len(prose.split())
    print(f"lengte: {n_woorden} woorden")
    if n_woorden > 850:
        fouten.append(f"{n_woorden} woorden (harde bovengrens: 850; dit is bijna altijd een teken dat de verteller te veel samenvat of herhaalt)")
    elif n_woorden < 500:
        waarschuwingen.append(f"{n_woorden} woorden (onder de richtlijn). Prima bij een dun interview. Vul alleen aan met een wél genoemd, ongebruikt feit uit het interview, nooit met verzonnen details.")
    elif n_woorden < 600 or n_woorden > 800:
        waarschuwingen.append(f"{n_woorden} woorden (richtlijn 600 tot 800)")

    # Quotes
    n_quotes = len([q for q in re.findall(QUOTE_RE, text) if len(q.split()) >= 4])
    print(f"quotes: {n_quotes}")
    if n_quotes < 3:
        waarschuwingen.append(f"maar {n_quotes} quotes; komt de ondernemer genoeg aan het woord?")
    if n_quotes > 12:
        waarschuwingen.append(f"{n_quotes} quotes; doet elke quote iets wat de verteller niet kan?")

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
    n_zinnen = len(re.findall(r"[.!?][\"”’']?(\s|$)", opening))
    if n_zinnen > 4:
        fouten.append(f"opening heeft {n_zinnen} zinnen (max 4, meestal 2 of 3)")
    elif n_zinnen == 4:
        waarschuwingen.append("opening heeft 4 zinnen; kan het korter?")
    first_word = re.sub(r"^[\"“]", "", opening.split()[0]) if opening else ""
    if taal == "nl" and first_word and re.match(r"^[A-Z][a-z]+$", first_word) and first_word not in ("Op", "In", "Toen", "Er", "Het", "De", "Een", "Wie", "Wat", "Hoe", "Soms", "Elke", "Al", "Als", "Na", "Voor", "Bij", "Tot", "Sinds", "Ergens", "Steeds", "Bijna", "Binnen", "Maandenlang", "Jarenlang", "Zijn", "Haar", "Hun", "Ieder", "Elk", "Ik", "We", "Wij", "Acht", "Twee", "Drie", "Vier", "Vijf", "Zes", "Tien", "Twaalf", "Vijfhonderd", "Honderd", "Duizend", "Vijftien", "Twintig", "Dertig", "Veertig", "Vijftig", "Negenhonderd", "Achtenvijftig", "Ongeveer", "Eind", "Begin", "Midden"):
        waarschuwingen.append(f"opening begint mogelijk met een naam: '{first_word}'")

    # Volledige naam moet minstens één keer in de lopende tekst staan
    m = re.search(r"\s-\s*(.+)$", titel_regel.strip())
    if m:
        body_zonder_titel = "\n".join(l for l in lines if not l.startswith("# "))
        for naam in re.split(r"\s*(?:&|\ben\b|\band\b)\s*", m.group(1).strip()):
            woorden = naam.strip().split()
            if len(woorden) >= 2:
                voornaam, achternaam = woorden[0], woorden[-1]
                if not re.search(re.escape(naam.strip()), body_zonder_titel) and \
                   not re.search(re.escape(voornaam) + r"\s+(?:\S+\s+){0,3}?" + re.escape(achternaam), body_zonder_titel):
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
