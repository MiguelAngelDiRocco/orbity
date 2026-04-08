# Orbita

Gamified multimedia tracking app. Track games, series and movies, earn XP, unlock achievements and compete with friends.

## Tech Stack

- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui
- **Animations:** Framer Motion
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** Auth.js (NextAuth v5) — email/password + Google OAuth
- **State:** Zustand (client) + TanStack Query (server)
- **APIs:** TMDB (series/movies), IGDB via Twitch (games)
- **i18n:** next-intl (es/en)
- **Testing:** Vitest + Playwright

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+ (or a hosted instance like Neon/Supabase)

### Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your database URL and API keys

# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed achievements
npm run db:seed

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### API Keys

- **TMDB:** Create an account at [themoviedb.org](https://www.themoviedb.org/settings/api) and get an API key
- **IGDB (Twitch):** Register an app at [dev.twitch.tv](https://dev.twitch.tv/console/apps) to get client ID and secret
- **Google OAuth:** Set up credentials at [Google Cloud Console](https://console.cloud.google.com/apis/credentials)

## Scripts

| Command               | Description               |
| --------------------- | ------------------------- |
| `npm run dev`         | Start development server  |
| `npm run build`       | Production build          |
| `npm run lint`        | Run ESLint                |
| `npm run format`      | Format code with Prettier |
| `npm run db:generate` | Generate Prisma client    |
| `npm run db:push`     | Push schema to database   |
| `npm run db:seed`     | Seed achievements         |
| `npm run db:studio`   | Open Prisma Studio        |
| `npm run test`        | Run unit tests            |
| `npm run test:e2e`    | Run E2E tests             |

## Project Structure

```
src/
├── app/
│   ├── [locale]/        # i18n routes (es/en)
│   │   ├── layout.tsx   # Locale provider
│   │   └── page.tsx     # Home page
│   ├── globals.css      # Theme & design tokens
│   └── layout.tsx       # Root layout (fonts, theme)
├── components/
│   └── ui/              # shadcn/ui components
├── generated/
│   └── prisma/          # Generated Prisma client
├── i18n/                # next-intl config
├── lib/
│   ├── db.ts            # Prisma client singleton
│   └── utils.ts         # Utility functions
└── middleware.ts         # i18n routing middleware
messages/
├── es.json              # Spanish translations
└── en.json              # English translations
prisma/
├── schema.prisma        # Database schema
└── seed.ts              # Achievement seeds
```
