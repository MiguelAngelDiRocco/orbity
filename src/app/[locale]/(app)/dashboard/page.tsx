import { Gamepad2, Flame, Settings, Trophy } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { xpProgress } from '@/lib/xp';
import { getSteamStats, getSteamLibrary } from '@/lib/actions/steam';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GameCarousel, type GameCarouselEntry } from '@/components/dashboard/game-carousel';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function initials(name?: string | null, username?: string | null): string {
  const str = username ?? name ?? '?';
  return str.slice(0, 2).toUpperCase();
}

function displayName(name?: string | null, username?: string | null): string {
  return username ?? name?.split(' ')[0] ?? 'Usuario';
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  // Core data
  const [profile, streak, steamProfile, recentAchievements] = await Promise.all([
    db.profile.findUnique({ where: { userId }, select: { totalXp: true, level: true } }),
    db.streak.findUnique({ where: { userId }, select: { currentDays: true } }),
    db.steamProfile.findUnique({ where: { userId }, select: { steamId: true } }),
    db.userAchievement.findMany({
      where: { userId, unlockedAt: { not: null } },
      orderBy: { unlockedAt: 'desc' },
      take: 5,
      include: { achievement: true },
    }),
  ]);

  const totalXp = profile?.totalXp ?? 0;
  const streakDays = streak?.currentDays ?? 0;
  const progress = xpProgress(totalXp);

  // Steam data — only if connected
  // eslint-disable-next-line react-hooks/purity -- server component, runs once per request
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [steamStats, topGames, recentDbGames] = steamProfile
    ? await Promise.all([
        getSteamStats(userId),
        getSteamLibrary(userId, { limit: 20 }),
        db.steamLibraryEntry.findMany({
          where: {
            userId,
            lastPlayed: { not: null, gte: thirtyDaysAgo },
          },
          include: { steamGame: true },
          orderBy: { lastPlayed: 'desc' },
          take: 20,
        }),
      ])
    : ([null, [], []] as const);

  // Map to serializable carousel entries
  const topCarouselEntries: GameCarouselEntry[] = topGames.map((e) => ({
    id: e.id,
    appId: e.appId,
    name: e.steamGame.name,
    headerImageUrl: e.steamGame.headerImageUrl,
    playtimeForever: e.playtimeForever,
    playtime2Weeks: e.playtime2Weeks,
    lastPlayedIso: e.lastPlayed ? e.lastPlayed.toISOString() : null,
  }));

  const recentCarouselEntries: GameCarouselEntry[] = recentDbGames.map((e) => ({
    id: e.id,
    appId: e.appId,
    name: e.steamGame.name,
    headerImageUrl: e.steamGame.headerImageUrl,
    playtimeForever: e.playtimeForever,
    playtime2Weeks: e.playtime2Weeks,
    lastPlayedIso: e.lastPlayed ? (e.lastPlayed as Date).toISOString() : null,
  }));

  // Derived Steam stats
  const avgHoursPerGame =
    steamStats && steamStats.totalGames > 0
      ? Math.round(steamStats.totalHours / steamStats.totalGames)
      : null;

  return (
    <div className="px-6 py-6 space-y-10">
      {/* ── SECTION 1: Hero row ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: user identity + XP progress */}
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 shrink-0">
            <AvatarImage src={session?.user?.image ?? undefined} />
            <AvatarFallback className="bg-[var(--color-amber-muted)] text-primary font-display text-xl font-700">
              {initials(session?.user?.name, session?.user?.username)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-700 tracking-tight truncate">
              Bienvenido, {displayName(session?.user?.name, session?.user?.username)}
            </h1>
            <p className="font-mono text-sm text-muted-foreground mt-0.5">
              Nivel {progress.level} · {totalXp.toLocaleString('es-AR')} XP
            </p>
            {/* XP progress bar */}
            <div className="mt-2 w-64">
              <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                {(progress.needed - progress.current).toLocaleString('es-AR')} XP para nivel{' '}
                {progress.level + 1}
              </p>
            </div>
          </div>
        </div>

        {/* Right: 4 big stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:shrink-0">
          {[
            {
              value: steamStats ? `${steamStats.totalHours.toLocaleString('es-AR')}h` : '—',
              label: 'Steam',
            },
            {
              value: steamStats ? steamStats.totalGames.toLocaleString('es-AR') : '—',
              label: 'Juegos',
            },
            {
              value: steamStats ? `${steamStats.hours2Weeks}h` : '—',
              label: 'Esta sem.',
            },
            {
              value: `${streakDays}d`,
              label: 'Racha',
            },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col items-start gap-0.5">
              <span className="font-mono text-[2rem] font-medium leading-none tabular-nums">
                {value}
              </span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── STEAM CONNECTED ─────────────────────────────────────────────── */}
      {steamProfile ? (
        <>
          {/* ── SECTION 2: Most played carousel ─────────────────────────── */}
          {topCarouselEntries.length > 0 && (
            <section>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-lg font-600">Más jugados</h2>
                {steamStats && (
                  <span className="font-mono text-xs text-muted-foreground shrink-0">
                    {steamStats.totalHours.toLocaleString('es-AR')}h en{' '}
                    {steamStats.totalGames.toLocaleString('es-AR')} juegos
                  </span>
                )}
              </div>
              <GameCarousel entries={topCarouselEntries} size="large" />
            </section>
          )}

          {/* ── SECTION 3: Recently played carousel ──────────────────────── */}
          {recentCarouselEntries.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-lg font-600">Jugado recientemente</h2>
              <GameCarousel entries={recentCarouselEntries} size="medium" />
            </section>
          )}

          {/* ── SECTION 4: Steam stats row ──────────────────────────────── */}
          {steamStats && (
            <section>
              <div className="grid gap-4 sm:grid-cols-3">
                {/* Most played game */}
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span className="text-xs">Más jugado</span>
                  </div>
                  {steamStats.mostPlayedGame ? (
                    <>
                      <p className="font-display text-sm font-600 truncate mt-1">
                        {steamStats.mostPlayedGame.name}
                      </p>
                      <span className="font-mono text-lg font-medium text-primary">
                        {steamStats.mostPlayedGame.hours.toLocaleString('es-AR')}h
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </div>

                {/* Most recent game */}
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Flame className="h-3.5 w-3.5" />
                    <span className="text-xs">Última sesión</span>
                  </div>
                  {steamStats.mostRecentGame ? (
                    <>
                      {steamStats.mostRecentGame.headerImageUrl && (
                        <div className="relative mt-1 h-10 w-full overflow-hidden rounded bg-muted/50">
                          <Image
                            src={steamStats.mostRecentGame.headerImageUrl}
                            alt={steamStats.mostRecentGame.name}
                            fill
                            className="object-cover"
                            sizes="280px"
                          />
                        </div>
                      )}
                      <p className="font-display text-sm font-600 truncate">
                        {steamStats.mostRecentGame.name}
                      </p>
                    </>
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </div>

                {/* Average hours per game */}
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Trophy className="h-3.5 w-3.5" />
                    <span className="text-xs">Promedio</span>
                  </div>
                  <span className="font-mono text-lg font-medium text-primary mt-1">
                    {avgHoursPerGame !== null ? `${avgHoursPerGame}h` : '—'}
                  </span>
                  <span className="text-xs text-muted-foreground">por juego</span>
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        /* ── SECTION 2 (no Steam): CTA banner ──────────────────────────── */
        <section>
          <div className="flex flex-col items-start gap-4 rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-muted)] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Gamepad2 className="h-8 w-8 shrink-0 text-primary" />
              <div>
                <p className="font-display text-base font-600">
                  Conectá Steam para ver tu biblioteca real
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Importá automáticamente tus juegos y horas jugadas.
                </p>
              </div>
            </div>
            <Button asChild className="shrink-0">
              <Link href={`/${locale}/settings?tab=connections`}>
                <Settings className="mr-2 h-4 w-4" />
                Conectar Steam
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* ── SECTION 5: Recent achievements ──────────────────────────────── */}
      {recentAchievements.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-lg font-600">Logros recientes</h2>
          <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recentAchievements.map(({ id, achievement, unlockedAt }) => (
              <div
                key={id}
                className="flex shrink-0 items-center gap-2 rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-muted)] px-3 py-2"
              >
                <Trophy className="h-4 w-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate max-w-[120px]">{achievement.nameEs}</p>
                  <p className="font-mono text-[10px] text-primary">+{achievement.xpBonus} XP</p>
                </div>
                {unlockedAt && (
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {new Date(unlockedAt).toLocaleDateString('es-AR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
