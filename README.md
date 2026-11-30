# Ondernemersverhalen-dashboard (Firm24 + Ligo)

Intern dashboard: pipeline, per verhaal alle gegevens, foto's op 1920×1080 (vervangt Canva/TinyPNG),
planning (di/do), CTA-rotatie en het Strapi-invulpakket. Next.js + Supabase, draait op Vercel.

## Eenmalig opzetten

1. **Supabase** (marketing@firm24.com): nieuw project, regio Frankfurt.
   - SQL Editor → inhoud van `supabase/migrations/0001_init.sql` draaien.
   - Authentication → Sign In / Providers → **"Allow new users to sign up" uit** (alleen uitnodiging).
   - Authentication → Users → Add user → je eigen e-mail + wachtwoord ("Auto confirm").
   - Jezelf beheerder maken (SQL Editor):
     ```sql
     insert into profiles (id, email, name, role)
     select id, email, 'Bas', 'admin' from auth.users where email = 'JOUW@EMAIL';
     ```
2. **GitHub** (marketing@firm24.com): privé-repository, deze map pushen.
3. **Vercel** (marketing@firm24.com): project importeren vanuit GitHub en env vars zetten
   (Project settings → API in Supabase):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (alleen server, nodig voor gebruikersbeheer)

Daarna: inloggen, onder **Gebruikers** kun je anderen toegang geven (tijdelijk wachtwoord, zelf te wijzigen).

## Lokaal draaien
```
cp .env.example .env.local   # waarden invullen
npm install && npm run dev
```

## Verhaal-opmaak (tab Verhaal)
Lege regel tussen alinea's · `## Kop` (alinea direct eronder mag) · `> citaat` = pull quote · `**vet**` · `[tekst](url)`.
