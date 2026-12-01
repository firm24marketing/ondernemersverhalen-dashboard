-- Logboek van de verhalentaak (skill firm24-ondernemersverhalen): één regel per geschreven verhaal.
-- De geplande taak leest de laatste regels om vorm, opening en toon te variëren, en schrijft er na elk verhaal één bij.
create table if not exists public.story_log (
  id uuid primary key default gen_random_uuid(),
  datum date not null default current_date,
  story_id uuid references public.stories(id) on delete set null,
  bedrijf text not null,
  vorm text not null,
  opening text not null,
  toon text not null,
  ruggengraat text not null,
  created_at timestamptz not null default now()
);
create index if not exists story_log_datum_idx on public.story_log (datum desc, created_at desc);

alter table public.story_log enable row level security;
drop policy if exists "leden volledige toegang" on public.story_log;
create policy "leden volledige toegang" on public.story_log
  for all using (public.is_member()) with check (public.is_member());

grant select, insert, update, delete on public.story_log to authenticated;
grant all on public.story_log to service_role;

-- Bestaand logboek overnemen (alleen als de tabel nog leeg is)
insert into public.story_log (datum, story_id, bedrijf, vorm, opening, toon, ruggengraat)
select v.datum::date, v.story_id::uuid, v.bedrijf, v.vorm, v.opening, v.toon, v.ruggengraat from (values
('2026-09-07', null, 'Intero ICT', 'Scène als rode draad', 'een scène (laptop op vakantie)', 'doener, droog', 'Een man die klanten niet met rust kan laten en nu, met zijn eerste collega, misschien voor het eerst echt op vakantie kan'),
('2026-09-08', null, 'NYRO Consultancy', 'Eén beslissing van alle kanten (herzien na feedback: feiten los tegen de bron gecontroleerd, voornaam ipv achternaam, minder herhaling van "schifting")', 'een zin van de ondernemer (hypotheekquote)', 'adviseur met verkopershart, hoog tempo', 'Een ondernemer die ''s nachts wakker lag over zijn hypotheek terwijl het bedrijf groeide, en leerde alleen te focussen op wat geld binnenbrengt'),
('2026-09-08', null, 'Savrum Solutions', 'De ondernemer aan het woord', 'een zin van de ondernemer (Engelse quote)', 'droog-direct, techneut', 'Een ingenieur die jarenlang de verkeerde zin verkocht en nu alles laat draaien om de negentig seconden voordat een klant besluit'),
('2026-09-08', null, 'DeJongSmit - Drone Technologies', 'Chronologie met één breuk', 'een tijdstip (het einde van zijn functie bij Shell)', 'nuchter-zakelijk, bouwer', 'Iemand die precies op het moment dat het voor de hand lag om terug te gaan, besloot dat dit zijn enige kans was om zelf iets te bouwen'),
('2026-09-08', null, 'Molema Mentoring & Coaching', 'Portret rond een tegenstrijdigheid', 'een cijfer/scène (de knikkerdeal)', 'warm-verhalend', 'Een self-made ondernemer die zijn hele leven bouwde en verkocht, tot vaderschap het hele doel omdraaide naar tijd met zijn gezin'),
('2026-09-08', null, 'PromptMarketing', 'Dip en herstel (variant op chronologie)', 'een scène (de lancering en de stilte erna)', 'adviseur, warm', 'Een bureau-oprichter die zijn spaargeld zag weglopen na een te brede propositie, en pas na een bewuste dip weer ging groeien'),
('2026-09-08', null, 'SOLIT', 'Het duo', 'een cijfer (vijfhonderd euro per persoon)', 'merkbouwer, cijfers en tempo', 'Twee buurjongens die een jaar lang de verkeerde klant najaagden zonder data, en nu op basis van data een miljoen paar sokken per jaar willen verkopen'),
('2026-09-08', null, 'Stratalytic', 'Scène als rode draad', 'een scène (de demo binnen een paar weken)', 'doener/bouwer, reflectief', 'Een freelancer die dacht dat ondernemen om bouwen draaide, ontdekte dat het om verkopen gaat, en nu wint met snelheid wat hij niet wint met schaal'),
('2026-09-14', null, 'EyeDrop', 'Het verborgen tweede probleem (nieuwe vorm)', 'een object (het stukje kunststof)', 'droog-precies, productdenker', 'Een ondernemer die een simpel hulpmiddel niet zelf bedacht, maar het bleef doordenken tot hij het echte, verborgen probleem vond, en ontdekte dat de markt daarna nog het grootste obstakel was'),
('2026-09-14', null, 'OpenIris', 'Eén beslissing van alle kanten', 'een tegenstelling (wat het was tegenover wat het werd)', 'nuchtere ontwikkelaar, precies', 'Een bouwer die eerst het verkeerde bouwde, een jaar lang alleen maar luisterde in plaats van coderen, en het advies dat die eerst negeerde liet bepalen wat het bedrijf werd'),
('2026-09-22', null, 'Unraveled Consultancy', 'Portret rond een tegenstrijdigheid', 'een vraag die anderen hem stelden ("Moet jij niet gaan ondernemen?")', 'bedachtzaam, warm, rustig ritme', 'Een man die jarenlang nee zei tegen ondernemen omdat hij bang was er alleen voor te staan, en die vlak voor zijn zestigste sprong en nu meer mensen om zich heen heeft en minder uren maakt dan in loondienst'),
('2026-09-29', null, 'EcoPowerCell', 'Chronologie met één breuk (breuk: te snel samenwerken voor de eerste referenties)', 'een cijfer (negentien)', 'nuchter, bouwer, zakelijk', 'Een jongen van negentien die zonder referenties begon, te snel met de verkeerde partijen werkte om ze te krijgen, en nu zelf grote referenties heeft'),
('2026-09-29', null, 'Senior Vacation Fun', 'Stelregels als leidraad (elke sectie hangt aan een uitspraak van de ondernemer)', 'een plek (Flachau)', 'opgewekt, ervaren, droog', 'Een man die zijn bedrijf verkocht, bijna zeventig is en toch weer begint, nu zonder stress en met zijn dochter in de operatie'),
('2026-10-13', null, 'Focus Techniek', 'De ondernemer aan het woord (dun interview, korte quotes; herzien met volledige methode)', 'een zin van de ondernemer ("Ga zo door.")', 'droog, kort, doener', 'Een man die nooit voorbereid is begonnen, alles leerde door te doen en wiens beste advies uit drie woorden bestaat'),
('2026-10-13', null, 'Salt & Light Events', 'Scène als rode draad (programma van het eerste grote event als BV in Rotterdam)', 'een scène (het programma in Rotterdam)', 'warm, direct', 'Een vrouw die zelf begon omdat de gospelscene weinig avondjes uit van kwaliteit had, en wier eerste grote gospelevent als BV nu in Rotterdam staat'),
('2026-10-13', null, 'JobsGenerator', 'Het duo', 'een woordenreeks uit vacatures (proactief, zelfstandig, teamplayer)', 'adviseur, precies, eerlijk over wat nog niet bewezen is', 'Twee partners die eerst willen vastleggen wat succes in een functie betekent voordat iemand wordt geselecteerd, en eerlijk zeggen dat hun aanpak nog niet bewezen is'),
('2026-10-19', null, 'New Reality Group', 'Portret rond een tegenstrijdigheid (meer bedrijven is niet het doel, tribune als beeld)', 'een bewering die door de feiten wordt tegengesproken ("Meer bedrijven hebben is niet het doel")', 'warm-nuchter, verteller rustig, quotes enthousiast', 'Twee ondernemers die overal kansen zien, meerdere bedrijven en een vakantiehuis bouwen en toch zeggen dat meer bedrijven niet het doel is, omdat ze zichzelf telkens op de tribune zetten om te zien of ze nog bouwen wat ze willen bouwen'),
('2026-11-02', null, 'PieterPost', 'Eén beslissing van alle kanten (beginnen omdat niet beginnen het grotere risico voelde)', 'een object (envelop en postzegel)', 'nuchter, UX-productdenker, droog', 'Een UX-ontwerper die zag dat AI-agents bij de brievenbus vastliepen, zelf weer bij de printer stond, en begon omdat niet beginnen het grotere risico voelde'),
('2026-11-03', null, 'PieterPost (opnieuw geschreven: docx van 11-02 ontbrak)', 'Chronologie met één breuk (breuk: te veel tegelijk willen, daarna focus op ondernemers)', 'een tijdsaanduiding (op dezelfde werkdag)', 'speels-nieuwsgierig, tastbaar, droog', 'Een productontwerper die plezier heeft in iets wat je kunt vastpakken, en pas focus kreeg toen hij kaarten, thema''s en landen losliet voor de ondernemers die bleven terugkomen'),
('2026-12-01', '3b449b26-ac88-4238-addb-e4fe2ca36257', 'Bould B.V.', 'Stelregels als leidraad (dun interview, elke sectie hangt aan een uitspraak van hemzelf)', 'een advies van de ondernemer (kerkhof-spreuk)', 'droog, bedaard, financieel-nuchter', 'Een man die klanten bewust niet vasthoudt (iets bijdragen en weg, anders daalt zijn waarde) en weet dat zelfstandig werken van buiten mooier lijkt dan van binnen, omdat niemand de zorgen ziet voor als er geen werk is'),
('2026-12-01', '8220f45d-92a2-43d5-9103-93d746ba70d6', 'NorthGate Advisory', 'De onderzoeksvraag als draad (nieuw: één vraag die hij zelf wil onderzoeken, beoogd en onbewezen blijft zo zichtbaar)', 'een cijfer (maandcijfers binnen vijf werkdagen, als beoogde prestatie)', 'ingetogen, formeel-nuchter, vertaalt vaktaal', 'Een financieel professional die niet langer uren wil verkopen, een model bouwt waarin technologie meer produceert dan één persoon, en erkent dat vakinhoudelijke kwaliteit alleen niet genoeg bleek en dat het concept nog in ontwikkeling is')
) v(datum, story_id, bedrijf, vorm, opening, toon, ruggengraat)
where not exists (select 1 from public.story_log);
