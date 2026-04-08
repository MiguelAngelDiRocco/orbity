# Orbita

Gamified multimedia tracking app — games, series, movies with XP, achievements, streaks and friend rankings.

## Stack

- **Runtime:** Node.js 20+
- **Framework:** Next.js 16.2 (App Router, Turbopack)
- **Language:** TypeScript (strict: true)
- **Styling:** Tailwind CSS v4 + shadcn/ui (new-york style)
- **Animations:** Framer Motion
- **Database:** PostgreSQL + Prisma 7 (adapter-pg)
- **Auth:** Auth.js / NextAuth v5 (JWT strategy, Credentials + Google OAuth)
- **State:** Zustand (client), TanStack Query (server)
- **i18n:** next-intl (es default, en) with `[locale]` route segment
- **Theme:** next-themes (dark default, light supported)
- **Fonts:** Inter (UI), JetBrains Mono (numbers/stats)
- **Testing:** Vitest (unit), Playwright (E2E)
- **APIs:** TMDB (series/movies), IGDB via Twitch (games), Steam (optional)

## Project Structure

```
src/
├── app/
│   ├── [locale]/                     # i18n pages (es/en)
│   │   ├── (auth)/                   # Auth pages (no sidebar)
│   │   │   ├── layout.tsx            # Glassmorphism card layout
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── forgot-password/page.tsx
│   │   ├── (app)/                    # Authenticated app pages
│   │   │   ├── layout.tsx            # Auth check + Sidebar + Header + MobileNav
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── games/page.tsx
│   │   │   ├── series/page.tsx
│   │   │   ├── movies/page.tsx
│   │   │   ├── achievements/page.tsx
│   │   │   ├── friends/page.tsx
│   │   │   ├── profile/page.tsx      # Own profile
│   │   │   ├── profile/edit/page.tsx # Edit profile form
│   │   │   └── u/[username]/page.tsx # Public profile (authenticated only in Phase 2)
│   │   ├── layout.tsx                # NextIntlClientProvider
│   │   └── page.tsx                  # Landing page (hero, features, CTAs)
│   ├── api/auth/[...nextauth]/       # Auth.js route handler
│   ├── globals.css                   # Theme tokens (HSL custom properties)
│   └── layout.tsx                    # Root: fonts, ThemeProvider, Providers
├── auth.ts                           # Full NextAuth config (server-side, uses Prisma)
├── auth.config.ts                    # Edge-safe auth config (used by middleware)
├── middleware.ts                     # Auth + i18n middleware (Edge Runtime)
├── components/
│   ├── common/
│   │   ├── theme-toggle.tsx
│   │   ├── language-toggle.tsx
│   │   └── user-menu.tsx             # Avatar dropdown (profile/settings/logout)
│   ├── layout/
│   │   ├── sidebar.tsx               # Desktop fixed sidebar with XP bar
│   │   ├── header.tsx                # Sticky header (search, notifications, UserMenu)
│   │   └── mobile-nav.tsx            # Bottom mobile navigation
│   ├── profile/
│   │   ├── stat-card.tsx             # Icon + value + label card
│   │   ├── level-progress.tsx        # XP progress bar with level labels
│   │   └── profile-edit-form.tsx     # Client form for profile editing
│   ├── providers.tsx                 # SessionProvider + QueryClientProvider
│   └── ui/                          # shadcn/ui components
├── generated/
│   └── prisma/                       # Generated Prisma client (gitignored)
├── hooks/
│   └── use-debounce.ts               # 300ms debounce hook
├── i18n/
│   ├── navigation.ts
│   ├── request.ts
│   └── routing.ts
├── lib/
│   ├── actions/
│   │   ├── auth.ts                   # registerUser, loginUser, logoutUser, checkUsernameAvailable
│   │   └── profile.ts                # updateProfile
│   ├── validations/
│   │   ├── auth.ts                   # loginSchema, registerSchema, forgotPasswordSchema
│   │   └── profile.ts                # updateProfileSchema
│   ├── db.ts                         # Prisma client singleton (PrismaPg adapter)
│   ├── utils.ts                      # cn() helper
│   └── xp.ts                         # XP formulas, level calculation, streak bonus
├── types/
│   └── next-auth.d.ts                # Extended Session/JWT (username, level, totalXp)
e2e/
├── global-setup.ts                   # Schema push to test DB + clean users
├── global-teardown.ts                # Clean test users
└── auth.spec.ts                      # 3 flows: register, invalid login, login→logout
messages/
├── es.json                           # Spanish translations
└── en.json                           # English translations
prisma/
├── schema.prisma                     # Full DB schema
└── seed.ts                           # 55 achievement seeds
playwright.config.ts                  # Playwright E2E config (webServer, globalSetup)
```

## Commands

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build (generates Prisma client first)
npm run test         # Run unit tests (Vitest)
npm run test:watch   # Watch mode tests
npm run test:e2e     # E2E tests (Playwright)
npm run lint         # ESLint
npm run format       # Prettier (write)
npm run format:check # Prettier (check only)
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:seed      # Seed achievements (requires DATABASE_URL)
npm run db:studio    # Open Prisma Studio
```

## Code Conventions

- **TypeScript strict** — no `any` without an eslint-disable comment explaining why
- **Conventional Commits** in English (enforced by commitlint + Husky)
- Atomic commits per logical change
- Prettier + ESLint run on pre-commit via lint-staged
- Spanish is the default locale; all user-facing strings go through next-intl
- Product/architecture decisions documented in DECISIONS.md

## Sensitive Zones — Do Not Modify Without Care

- **`prisma/schema.prisma`** — schema changes need migration planning; never remove fields without checking existing data
- **`src/lib/xp.ts`** — XP formulas and level curves are covered by unit tests (xp.test.ts); any change here must pass existing tests or update them deliberately
- **`src/auth.ts` + `src/auth.config.ts`** — auth flow split: `auth.config.ts` is Edge-safe (no Prisma), `auth.ts` has the full server config; don't merge them
- **`src/middleware.ts`** — runs on Edge Runtime, cannot import Node.js modules (no Prisma client, no fs, no path)

## External APIs

- **TMDB** (series/movies): key in `TMDB_API_KEY` / `TMDB_ACCESS_TOKEN` — get from themoviedb.org/settings/api
- **IGDB** (games): uses Twitch OAuth — `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` from dev.twitch.tv
- **Steam** (optional sync): `STEAM_API_KEY` from steamcommunity.com/dev/apikey
- **Google OAuth**: `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` from Google Cloud Console
- All keys are in `.env` (gitignored), template in `.env.example`

## Current State

- **Phase 1: COMPLETE** — project setup, full Prisma schema, 55 achievement seeds, Auth.js skeleton, i18n, theme, DX tooling
- **Phase 2: COMPLETE** — auth pages (login/register/forgot-password), app shell (sidebar/header/mobile-nav), profile pages (own/edit/public), landing page, Playwright E2E config, 41 unit tests passing, build clean
- Phases 3-7: TMDB/IGDB integration, tracking, gamification, social, deploy

## Key Technical Notes

- **Zod v4**: uses `error.issues` (not `error.errors`) in `safeParse` results
- **Prisma v7 + PrismaPg**: `PrismaClient` requires `{ adapter }` constructor arg; PrismaAdapter needs `db as any` cast (Prisma v7 generates its own client type, not `@prisma/client`)
- **Auth split**: `auth.config.ts` = Edge-safe (no Node modules); `auth.ts` = server-only with PrismaAdapter
- **Session Pooler**: Supabase connection via pooler host:5432 (not direct host); works for both app and `prisma db push`
- **Streaks**: `User.streaks` is an array (`Streak[]`) — always query with `take: 1, orderBy: { createdAt: 'desc' }`
- **Profile vs User**: `level` and `totalXp` live on the `Profile` model, not on `User`; session enriches JWT from Profile
- **React Compiler + react-hook-form**: produces `react-hooks/incompatible-library` lint warnings (expected, not errors)
- **vi.hoisted()**: required for Vitest mocks that reference each other at module level

## Related Files

- [DECISIONS.md](./DECISIONS.md) — architectural decision log
- [README.md](./README.md) — setup guide and project overview
