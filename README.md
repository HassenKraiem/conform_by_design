# Conforme by Design — Nuit de l'Info 2026

Site « privacy by design » : mentions légales et politique de confidentialité fidèles au code, partage social
sans traceur, mesure d'audience anonyme maison (sans cookie, consultable publiquement), aucun service tiers.

- `src/pages/*.html` + `src/layout.html` → `public/*.html` via `node tools/build.mjs` (aucune dépendance)
- `public/js/measure.js` : tout le code de mesure côté navigateur (1 requête : le chemin de la page)
- `api/hit.ts` : enregistre page + minute (ni IP, ni User-Agent, ni identifiant), purge > 13 mois
- `api/stats.ts` : statistiques publiques (agrégats + 30 dernières visites)
- `supabase/schema.sql` : table `hits`, vue `hit_stats`, accès public bloqué
- `vercel.json` : région Paris, Content-Security-Policy `default-src 'self'`, en-têtes de sécurité

En local : `npm run dev` → http://localhost:3000 (statistiques en mémoire, la base de production n'est jamais touchée).

Variables d'environnement (Vercel, côté serveur uniquement) : `SUPABASE_URL`, `SUPABASE_SECRET_KEY`.
