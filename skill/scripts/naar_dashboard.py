#!/usr/bin/env python3
"""Vervangt export.sh: zet een verhaal pas in het dashboard als de poortwachter slaagt.
Gebruik: naar_dashboard.py <werkmap> <slug> <story_id> <vorm> <opening> <toon> <ruggengraat>
Draait eerst gate.py. Slaagt die, dan zet het v2 om naar de dashboardnotatie (geen titel,
tussenkop = alinea die helemaal **vet** is, pull quote = alinea die helemaal *cursief* is)
en schrijft <werkmap>/<slug>-dashboard.sql. Voer dat bestand ongewijzigd uit met de
Supabase-connector (execute_sql, project bauwzvnqhcqqgeqfsbrb). Het overschrijft nooit een
bestaand verhaal: alleen als story_markdown nog leeg is. In dezelfde query gaat de status van
'verhaal_schrijven' (kolom Verhaal maken) naar 'verhaal_check' (kolom Verhaal gemaakt); een andere
status blijft ongemoeid."""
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

def dq(t):
    tag = "v" + secrets.token_hex(4)
    return f"${tag}${t}${tag}$"

def main():
    if len(sys.argv) != 8: fail(__doc__)
    w, slug, sid, vorm, opening, toon, rug = sys.argv[1:]
    if not re.fullmatch(r"[0-9a-f-]{36}", sid): fail("story_id is geen uuid")
    here = os.path.dirname(os.path.abspath(__file__))
    r = subprocess.run([sys.executable, os.path.join(here, "gate.py"), w, slug])
    if r.returncode != 0: fail("poortwachter niet gepasseerd, niets naar het dashboard geschreven")
    md = naar_markdown(open(os.path.join(w, f"{slug}-v2.md"), encoding="utf-8").read())
    if "—" in md or re.search(r"firm\s?24", md, re.I): fail("em-dash of Firm24 in het verhaal")
    sql = f"""with upd as (
  update public.stories set story_markdown = {dq(md)},
    status = case when status = 'verhaal_schrijven' then 'verhaal_check'::public.story_status else status end
  where id = '{sid}' and coalesce(story_markdown, '') = ''
  returning id, company_name
), ev as (
  insert into public.story_events (story_id, type, message)
  select id, 'systeem', 'Verhaal geschreven door Claude (geplande taak), staat in Verhaal gemaakt, klaar om te controleren in het tabblad Verhaal' from upd
  returning story_id
)
insert into public.story_log (story_id, bedrijf, vorm, opening, toon, ruggengraat)
select id, coalesce(company_name, {dq(slug)}), {dq(vorm)}, {dq(opening)}, {dq(toon)}, {dq(rug)} from upd
returning story_id, bedrijf;
"""
    out = os.path.join(w, f"{slug}-dashboard.sql")
    open(out, "w", encoding="utf-8").write(sql)
    print(f"KLAAR: {out} ({len(md.split())} woorden). Voer dit bestand ongewijzigd uit met execute_sql. "
          "Geeft de query 0 rijen terug, dan stond er al een verhaal en is er niets overschreven.")

main()
