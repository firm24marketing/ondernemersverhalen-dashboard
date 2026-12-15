#!/usr/bin/env python3
"""Zet een verhaal pas in het dashboard als de poortwachter slaagt.
Gebruik: naar_dashboard.py <werkmap> <slug> <story_id> <vorm> <opening> <toon> <ruggengraat> [--dry-run]

Draait eerst gate.py. Slaagt die, dan zet het v2 om naar de dashboardnotatie (geen titel,
tussenkop = alinea die helemaal **vet** is, pull quote = alinea die helemaal *cursief* is),
controleert de omzetting en schrijft <werkmap>/<slug>-dashboard.sql. Voer dat bestand ongewijzigd
uit met de Supabase-connector (execute_sql, project bauwzvnqhcqqgeqfsbrb).

Wat die ene query doet, alles of niets:
- story_markdown vullen, alleen als dat nog leeg is (een bestaand verhaal wordt nooit overschreven);
- de status van 'verhaal_schrijven' (kolom Verhaal maken) naar 'verhaal_check' (kolom Verhaal gemaakt);
  een andere status blijft ongemoeid. Dit is de enige statusovergang die de skill ooit maakt;
- een regel in story_events (historie) en in story_log (logboek);
- het origineel van Claude bewaren in story_texts (kind 'claude_origineel'), zodat later te zien is
  wat de redactie heeft veranderd. Dat bestand wordt nooit overschreven.

--dry-run: draait de poortwachter en de omzetting, maar schrijft geen SQL. Gebruik dit voor tests
op bestaande interviews; het resultaat staat dan in <slug>-dashboard-dryrun.md."""
import sys, os, re, subprocess, secrets

def fail(msg): print("GEWEIGERD: " + msg); sys.exit(1)

def naar_markdown(v2):
    blokken, huidig = [], []
    for regel in v2.splitlines():
        s = regel.strip()
        if not s:
            if huidig: blokken.append(" ".join(huidig)); huidig = []
            continue
        if s.startswith("# ") and not blokken and not huidig:
            continue  # titel: die maakt het dashboard zelf
        if s.startswith("## "):
            if huidig: blokken.append(" ".join(huidig)); huidig = []
            blokken.append("**" + s[3:].strip() + "**")
            continue
        huidig.append(s)
    if huidig: blokken.append(" ".join(huidig))
    return "\n\n".join(blokken) + "\n"

def controleer(v2, md):
    if "—" in md or re.search(r"firm\s?24", md, re.I): fail("em-dash of Firm24 in het verhaal")
    if re.search(r"^\s*#", md, re.M): fail("omzetting: er staat nog een markdown-kop (#) in de dashboardversie")
    koppen = [l for l in v2.splitlines() if l.startswith("## ")]
    vet = [b for b in md.split("\n\n") if re.fullmatch(r"\*\*[^*]+\*\*", b.strip())]
    if len(koppen) != len(vet): fail(f"omzetting: {len(koppen)} kopjes in v2 maar {len(vet)} in de dashboardversie")
    if len(re.findall(r"\w+", md)) < 0.95 * len(re.findall(r"\w+", "\n".join(l for l in v2.splitlines() if not l.startswith("# ")))):
        fail("omzetting: er is tekst verloren gegaan")
    if md.count("**") % 2 or len(re.findall(r"(?<!\*)\*(?!\*)", md)) % 2:
        fail("omzetting: ongepaarde * of ** (vet/cursief) in de dashboardversie")

def dq(t):
    tag = "v" + secrets.token_hex(4)
    return f"${tag}${t}${tag}$"

def main():
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    dry = len(args) != len(sys.argv) - 1
    if len(args) != 7: fail(__doc__)
    w, slug, sid, vorm, opening, toon, rug = args
    if not re.fullmatch(r"[0-9a-f-]{36}", sid): fail("story_id is geen uuid")
    here = os.path.dirname(os.path.abspath(__file__))
    r = subprocess.run([sys.executable, os.path.join(here, "gate.py"), w, slug])
    if r.returncode != 0: fail("poortwachter niet gepasseerd, niets naar het dashboard geschreven")
    v2 = open(os.path.join(w, f"{slug}-v2.md"), encoding="utf-8").read()
    md = naar_markdown(v2)
    controleer(v2, md)
    if dry:
        out = os.path.join(w, f"{slug}-dashboard-dryrun.md")
        open(out, "w", encoding="utf-8").write(md)
        print(f"DRY-RUN: {out} ({len(md.split())} woorden). Er is geen SQL geschreven en niets naar het dashboard gegaan.")
        return
    sql = f"""with upd as (
  update public.stories set story_markdown = {dq(md)},
    status = case when status = 'verhaal_schrijven' then 'verhaal_check'::public.story_status else status end
  where id = '{sid}' and coalesce(story_markdown, '') = ''
  returning id, company_name, status
), orig as (
  insert into public.story_texts (story_id, kind, label, content)
  select id, 'claude_origineel', 'Origineel van Claude (niet bewerken)', {dq(md)} from upd
  on conflict (story_id, kind) do nothing
  returning story_id
), ev as (
  insert into public.story_events (story_id, type, message)
  select id, 'systeem', 'Verhaal geschreven door Claude (geplande taak), staat in Verhaal gemaakt, klaar om te controleren in het tabblad Verhaal' from upd
  returning story_id
)
insert into public.story_log (story_id, bedrijf, vorm, opening, toon, ruggengraat)
select id, coalesce(company_name, {dq(slug)}), {dq(vorm)}, {dq(opening)}, {dq(toon)}, {dq(rug)} from upd
returning story_id, bedrijf, (select status::text from upd) as status;
"""
    out = os.path.join(w, f"{slug}-dashboard.sql")
    open(out, "w", encoding="utf-8").write(sql)
    print(f"KLAAR: {out} ({len(md.split())} woorden). Voer dit bestand ongewijzigd uit met execute_sql. "
          "Eén rij terug met status verhaal_check: gelukt. Nul rijen: er stond al een verhaal, er is niets overschreven.")

main()
