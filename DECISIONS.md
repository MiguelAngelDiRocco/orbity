# Architectural Decisions

This file documents key architectural and product decisions made during development.

## D001 - Package manager: npm

**Date:** 2026-04-08
**Decision:** Use npm instead of pnpm or yarn.
**Reason:** Simplicity, no extra install required, good enough for a project of this size.

## D002 - i18n strategy: next-intl with `[locale]` route segment

**Date:** 2026-04-08
**Decision:** Use next-intl with a `[locale]` dynamic segment in the App Router.
**Reason:** First-class RSC support, built-in routing, and clean separation. Spanish is the default locale.

## D003 - Database ORM: Prisma with generated client

**Date:** 2026-04-08
**Decision:** Use Prisma ORM with PostgreSQL and generated client output to `src/generated/prisma`.
**Reason:** Type-safe queries, easy schema migrations, good DX with Prisma Studio.

## D004 - Auth: Auth.js (NextAuth v5) with Prisma adapter

**Date:** 2026-04-08
**Decision:** Use NextAuth v5 (beta) with the Prisma adapter for session/account storage.
**Reason:** Native Next.js integration, supports email/password + OAuth, adapter pattern for DB.

## D005 - Theme system: CSS custom properties with next-themes

**Date:** 2026-04-08
**Decision:** Use HSL-based CSS custom properties with `next-themes` for dark/light mode switching.
**Reason:** Works with shadcn/ui's theming approach, server-compatible, no flash of wrong theme.

## D006 - Achievement i18n: in-database bilingual fields

**Date:** 2026-04-08
**Decision:** Store achievement names and descriptions in both Spanish and English directly in the Achievement model (`nameEs`, `nameEn`, `descEs`, `descEn`).
**Reason:** Achievements are seeded data, not user-generated. Avoids a separate translations table while keeping the seed file as the single source of truth. Easy to extend to more languages later by adding columns.

## D007 - XP formula: exponential curve with configurable values

**Date:** 2026-04-08
**Decision:** XP needed per level = `100 * level^1.5` (rounded). Streak bonus: +5% per 7-day streak, capped at +50%.
**Reason:** Smooth curve that feels rewarding early but prevents trivial leveling later. The cap prevents streaks from becoming overpowered.

## D008 - Component library: shadcn/ui (New York style)

**Date:** 2026-04-08
**Decision:** Use shadcn/ui with the "new-york" style variant.
**Reason:** Copy-paste components, full control, works with Tailwind v4, accessible by default.

## D009 - Single-package over monorepo

**Date:** 2026-04-08
**Decision:** Keep the project as a single-package Next.js app instead of a monorepo (Turborepo/Nx).
**Reason:** The project is a single Next.js frontend with API routes — a monorepo adds tooling complexity (workspaces, shared configs, cross-package builds) with no benefit. If a separate backend (FastAPI) or mobile app appears later, we can migrate to Turborepo at that point.
