# CogniAgora

<p align="center">
  <a href="https://www.gnu.org/licenses/gpl-3.0">
    <img src="https://img.shields.io/badge/License-GPLv3-purple.svg" alt="License: GPL v3"/>
  </a>
  <img src="https://img.shields.io/badge/version-0.11.0-blue.svg" alt="Version: 0.11.0"/>
</p>

<p align="center">
  <a href="https://skillicons.dev">
    <img src="https://skillicons.dev/icons?i=nextjs,tailwindcss,supabase,css,typescript" alt="Tech stack"/>
  </a>
</p>

<p align="center">
  <strong>CogniAgora</strong> este o platformă educațională modernă, centrată pe autocunoaștere și învățare eficientă. Utilizatorii își descoperă stilul propriu de învățare (vizual, auditiv, kinestezic) și învață prin lecții adaptate, grupuri de studiu, sesiuni live programate și instrumente de concentrare.
</p>

---

## Funcționalități principale

### Învățare și progres
- **Test de stil de învățare** la înregistrare — lecțiile sunt apoi recomandate/pe stil, cu redirect automat până la completare
- **Lecții** cu conținut Markdown (fișier sau direct în baza de date), dificultate, XP, durată estimată și stil; pe `/lectii`: căutare instant (insensibilă la diacritice), filtre pe stil/dificultate, „doar nefinalizate" și bară de progres general
- **Dashboard** cu statistici (XP, nivel, serie de studiu, lecții finalizate), „continuă de unde ai rămas", activitate recentă, taskuri apropiate și insigne recente
- **Pagina Progres** (`/progres`): progres general, serie curentă/record, grafic de activitate pe 7 zile, insigne cu progres și istoricul lecțiilor finalizate
- **Sistem de insigne (badges)** — criterii definite în DB, evaluate server-side de RPC-uri, cu recompense XP; XP, niveluri și streak-uri menținute autoritar pe server

### Grupuri de studiu (`/grupuri`)
- Creare grupuri publice/private, cu descriere și **subiecte** (folosite la căutare/filtrare)
- Alăturare cu **cod de invitație** sau direct în grupuri publice; rate-limiting pe încercările repetate
- Hub cu tab-uri (Grupurile mele · Publice · Live), căutare, sortare și contoare
- Pagină de grup: clasament pe XP/streak/lecții, membri cu roluri (proprietar/admin/membru — promovare, retrogradare, eliminare, transfer automat al proprietății la părăsire), postări cu like-uri, editare/ștergere, **comentarii imbricate cu răspunsuri**, și feed de activitate recentă

### Sesiuni live (`/grupuri`, tab-ul Live)
- Programarea de sesiuni de studiu per grup (titlu, descriere, interval, număr maxim de participanți)
- Înscriere/părăsire cu capacitate verificată server-side; anulare de către organizator sau admini de grup
- Starea „live" e derivată din program (început/sfârșit), fără procese de fundal

### Unelte de studiu (`/unelte`)
- Temporizator **Pomodoro**, generator de **sunete ambientale**, **Agenda** și **Todo** (cu deadline-uri și prioritizare)

### Profesori și administratori
- **Panou profesor** (`/profesor`): lecții proprii, filtrare pe stare + căutare, publicare draft/publicat
- **Editor de lecții fără Markdown manual**: bară de instrumente (bold, italic, subliniat, titluri, liste, checklist, citat, cod, link, imagine, tabel, aliniere) cu toggle la reapăsare și **previzualizare live** — randarea pentru elevi trece printr-un sanitizator allowlist pentru HTML-ul inserat
- **Admin**: același panou, pe toate lecțiile; ștergerea contului este RPC-only sub RLS

---

## Tehnologii

- **Front-end**: React 19 + Next.js 16 (App Router, `proxy.ts`)
- **Limbaj**: TypeScript strict (`strict` complet + `noFallthroughCasesInSwitch`, `noImplicitOverride`)
- **Style**: TailwindCSS 4 + shadcn/ui + Radix UI primitives
- **Animații**: Framer Motion
- **Back-end**: Next.js Route Handlers + Supabase (PostgreSQL, Auth, RLS, funcții RPC `SECURITY DEFINER`)
- **Autentificare**: Supabase Auth prin proxy de sesiune la fiecare request
- **Testare**: Vitest (unitare + contracte API + teste de tip pe schemă), Playwright (e2e)
- **PWA**: Service Worker, Manifest, suport offline
- **Hosting**: Vercel (CI/CD automat)

---

## Cerințe sistem

### Pentru utilizatori
- Browser modern (Chrome, Firefox, Edge, Safari)
- Conexiune la internet
- Disponibil ca PWA instalabilă

### Pentru dezvoltare locală
- Node.js 20+
- pnpm
- Git
- Cont Supabase (gratuit pentru dezvoltare)

---

## Instalare (local)

1. Clonează repository-ul:
   ```bash
   git clone https://github.com/danielpos178/cognispace.git
   cd cognispace
   ```

2. Instalează dependențele:
   ```bash
   pnpm install
   ```

3. Creează un proiect Supabase și aplică schema:
   - În noul proiect, deschide **SQL Editor**
   - Rulează integral fișierul [`database.sql`](./database.sql) din rădăcina proiectului (tabele, RLS, funcții RPC, seed-uri; scriptul e idempotent și poate fi rulat din nou la actualizări)

4. Configurează variabilele de mediu:
   ```bash
   cp .env.example .env.local
   ```
   Completează `.env.local` cu valorile din proiectul tău Supabase (**Settings → API**):
   - `NEXT_PUBLIC_SUPABASE_URL` — URL-ul proiectului
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — cheia publică (publishable)
   - `SUPABASE_SERVICE_ROLE_KEY` — cheia service-role (**secretă**, doar pentru operații admin server-side)
   - `SITE_URL` — URL-ul site-ului (ex. `http://localhost:3000`)

5. Rulează în dezvoltare:
   ```bash
   pnpm dev
   ```

6. Accesează aplicația la [http://localhost:3000](http://localhost:3000)

---

## Scripturi disponibile

| Comandă | Descriere |
|---------|-----------|
| `pnpm dev` | Rulează serverul de dezvoltare |
| `pnpm dev:turbo` | Server de dezvoltare cu Turbopack |
| `pnpm build` | Construiește aplicația pentru producție |
| `pnpm start` | Pornește serverul de producție |
| `pnpm run test:unit` | Rulează testele unitare/contract cu Vitest |
| `pnpm run test:e2e` | Rulează testele end-to-end cu Playwright |
| `pnpm run lint` | Verifică codul cu ESLint |
| `pnpm run lint:fix` | Corectează problemele de linting |

---

## Testare

### Teste unitare și de contract (Vitest)
Suita acoperă:
- **Logică pură** — `lib/utils/__tests__/`, `lib/__tests__/` (rate limiting, parsare body, validare payload-uri)
- **Componente** — `components/**/__tests__/` (postări/comentarii/like-uri, browser de lecții)
- **Proxy (middleware)** — `lib/supabase/__tests__/proxy.test.ts`: redirecturi de autentificare, căi publice, excluderea rutelor API, redirectul spre quiz la `learning_style` lipsă
- **Teste de tip pentru schema DB** — `types/__tests__/database-schema.test.ts`: aserțiuni `expectTypeOf` pe tipurile generate (validate și de `tsc`/build)
- **Contracte HTTP pentru rute API** — `app/api/__tests__/route-contracts.test.ts`: statusuri și forma JSON pentru join/join-public, live-sessions și crearea de lecții (inclusiv protecția anti mass-assignment)

```bash
pnpm run test:unit
```

Pragurile de acoperire configurate în `vitest.config.ts` sunt de 80% (linii, funcții, branch-uri, statements) pentru codul din `lib/`, `components/`, `app/`, `hooks/` și `types/`.

### Teste e2e (Playwright)
Testele end-to-end se află în `tests/` și rulează pe branch-ul `main`:

```bash
pnpm run test:e2e
```

---

## Structură proiect

```
cogniagora/
├── app/                    # App Router (Next.js 16)
│   ├── api/                # Route handlers (groups, lessons, live-sessions, admin…)
│   ├── dashboard/          # Panou principal utilizator
│   ├── lectii/             # Lista + pagina de lecție
│   ├── grupuri/            # Hub grupuri + pagina de grup ([id])
│   ├── progres/            # Progres, streak, insigne
│   ├── unelte/             # Pomodoro, sunete, agenda, todo (tab-uri)
│   ├── agenda/ todo/       # Pagini independente pentru unelte
│   ├── quiz/               # Test de stil de învățare
│   ├── profesor/ admin/    # Panouri profesor / administrator
│   ├── setari/             # Setări cont
│   ├── login/ register/    # Autentificare
│   └── documentatie/ termeni/  # Pagini statice
├── components/
│   ├── ui/                 # Componente shadcn/ui
│   ├── dashboard/          # Secțiunile dashboard-ului
│   ├── lessons/            # Carduri, conținut, editorul de lecții e în profesor/
│   ├── groups/             # Hub, carduri, postări, comentarii, sesiuni live
│   ├── progress/           # Streak, grafic activitate, lecții finalizate
│   ├── achievements/       # Grid de insigne + popup de deblocare
│   ├── profesor/           # Panou profesor + editor Markdown cu toolbar
│   ├── admin/              # Componente de administrare
│   ├── tools/              # Pomodoro, sunete, agenda, todo
│   ├── settings/           # Cont și ștergere cont
│   └── layout.tsx          # Layout comun (navbar + footer)
├── lib/
│   ├── supabase/           # Clienți Supabase (browser/server/proxy)
│   ├── utils/              # Nivel, streak, utilitare
│   ├── api-body.ts         # Parsare tipată a body-urilor API
│   ├── lesson-payload.ts   # Validare whitelist pentru payload-uri de lecții
│   ├── group-topics.ts     # Validare subiecte de grup
│   ├── markdown-toolbar.ts # Transformări de text pentru editor
│   ├── rehype-safe-raw.ts  # Sanitizator allowlist pentru HTML în Markdown
│   └── rate-limit.ts       # Rate limiting in-memory pentru rute sensibile
├── hooks/                  # Hook-uri React custom
├── types/                  # Tipuri generate ale schemei DB (+ teste de tip)
├── content/                # Conținut lecții găzduit ca fișiere Markdown
├── database.sql            # Schema completă DB (tabele, RLS, RPC-uri, seed)
├── proxy.ts                # Proxy de sesiune/rute (echivalentul Next 16 al middleware.ts)
└── tests/                  # Teste e2e Playwright
```

---

## Proxy (middleware)

În Next.js 16, convenția `middleware.ts` este **depreciată și redenumită `proxy.ts`** — proiectului îi corespunde `proxy.ts` din rădăcină, care rulează înainte de randare la fiecare request:

- Reînprospătează sesiunea Supabase (`auth.getUser()`) și propagă cookie-urile — obligatoriu pentru ca SSR-ul să nu deconecteze utilizatorii
- Redirectează utilizatorii neautentificați spre `/login` (excepții: `/`, `/login`, `/register`, `/documentatie`, `/termeni`, `/auth/callback`; rutele `/api/*` nu sunt redirectate — ele răspund cu 401 JSON propriu)
- Redirectează utilizatorii autentificați spre `/dashboard` de pe `/login`/`/register`
- Redirectează utilizatorii confirmați fără stil de învățare setat spre `/quiz`

Logica efectivă trăiește în `lib/supabase/proxy.ts` (`updateSession`) și e acoperită de teste unitare.

### Securitate (bază de date și API)
- **RLS pe toate tabelele**, cu politici pe roluri de grup și proprietate; scrierile sensibile (XP, roluri, membership) trec doar prin funcții RPC `SECURITY DEFINER` cu verificare de rol în interior
- **Body-uri API tratate ca `unknown`**: parsate cu `parseJsonObject` și îngustate câmp cu câmp (nicio atingere de `any` în rute); payload-urile de lecții sunt whitelist-ate înainte de insert/update
- Granturi pe coloane minime pentru client (ex. `invite_code` e expus doar membrilor, prin RPC-uri)
- HTML-ul brut din Markdown-ul lecțiilor ajunge în pagină doar prin `rehype-raw` + sanitizatorul allowlist (`lib/rehype-safe-raw.ts`)

---

## Bază de date

Schema completă este în [`database.sql`](./database.sql): **21 tabele**, politici RLS, funcții RPC și date de seed. Principalele zone:

- `profiles` — profiluri cu XP, streak, rol și stil de învățare
- `lessons` / `lesson_progress` — lecții și progresul utilizatorilor
- `badges` / `user_badges` — sistem de insigne (criterii + progres evaluate în RPC-uri)
- `groups` / `group_members` / `group_posts` / `group_post_likes` / `group_comments` / `group_activity` — grupuri, membri, postări, like-uri, comentarii și feed de activitate
- `live_sessions` / `live_session_participants` — sesiuni de studiu programate și participanți
- `tasks`, `goals`, `journal_entries` — planificare și reflecție
- `activity_log`, `xp_events`, `daily_activity`, `method_usage`, `user_settings` — jurnal de evenimente și agregări zilnice

Tipurile TypeScript ale schemei sunt în [`types/supabase.ts`](./types/supabase.ts) și sunt păstrate sincronizate cu `database.sql` (gardă prin teste de tip).

---

## CI/CD

**CI** (`.github/workflows/ci.yml`) rulează la push pe `main` și la pull requesturi spre `main`: instalare `pnpm` (versiunea e fixată prin câmpul `packageManager`), lint, typecheck, teste unitare + contracte, build (cu cache `.next/cache`), apoi teste e2e Playwright pe serverul de producție. Workflow-ul folosește doar valori dummy pentru build și e2e; variabilele reale trăiesc în Vercel.

**Deploy-ul se face din Vercel** (Git integration): conectează repository-ul în Vercel (*Add New → Project → Import*) și setează variabilele de mediu în *Project → Settings → Environment Variables* (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`). Din acel moment:

- push pe `main` → deployment de **producție** automat
- pull requesturi → **preview deployments** cu URL propriu, comentate în PR

Nu sunt necesare secrete GitHub pentru deploy. Dacă vrei ca deploy-ul de producție să aștepte CI verde înainte de publicare, activează în Vercel (*Project → Settings → Git*) opțiunea care blochează deployment-urile până trec status checks-urile de pe GitHub.

---

## Contribuire

1. Fork repository-ul
2. Creează un feature branch (`git checkout -b feature/nume-featura`)
3. Commitsizează modificările (`git commit -m 'Adaugă feature X'`)
4. Push la branch (`git push origin feature/nume-featura`)
5. Deschide un Pull Request

---

## Licență

Acest proiect este licențiat sub GNU General Public License v3.0 — vezi fișierul `LICENSE` pentru detalii.
