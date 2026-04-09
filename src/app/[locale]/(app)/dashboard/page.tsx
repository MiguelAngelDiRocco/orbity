import { Gamepad2, Flame, Settings, Trophy } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { xpProgress } from '@/lib/xp';
import { getSteamStats, getSteamLibrary } from '@/lib/actions/steam';
import { getRiotStats } from '@/lib/actions/riot';
import { getFriends } from '@/lib/actions/friends';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GameCarousel, type GameCarouselEntry } from '@/components/dashboard/game-carousel';
import { QuickAccessCards } from '@/components/dashboard/quick-access-cards';
import { RiotDashboardPanel } from '@/components/dashboard/riot-panel';
import { StatsPanel, type StatsPeriodData } from '@/components/dashboard/stats-panel';
import { RankingPanel, type RankingEntry } from '@/components/dashboard/ranking-panel';
import {
  ActivityFeedPanel,
  type SerializedFeedItem,
} from '@/components/dashboard/activity-feed-panel';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function initials(name?: string | null, username?: string | null): string {
  const str = username ?? name ?? '?';
  return str.slice(0, 2).toUpperCase();
}

function displayName(name?: string | null, username?: string | null): string {
  return username ?? name?.split(' ')[0] ?? 'Usuario';
}

async function getStats(userId: string, since: Date): Promise<StatsPeriodData> {
  const [
    xpAgg,
    gamesAdded,
    seriesAdded,
    moviesAdded,
    episodesWatched,
    moviesWatched,
    gamesCompleted,
    hoursAgg,
  ] = await Promise.all([
    db.xpEvent.aggregate({ where: { userId, createdAt: { gte: since } }, _sum: { amount: true } }),
    db.gameEntry.count({ where: { userId, createdAt: { gte: since }, deletedAt: null } }),
    db.seriesEntry.count({ where: { userId, createdAt: { gte: since }, deletedAt: null } }),
    db.movieEntry.count({ where: { userId, createdAt: { gte: since }, deletedAt: null } }),
    db.episodeWatched.count({ where: { seriesEntry: { userId }, watchedAt: { gte: since } } }),
    db.movieEntry.count({
      where: { userId, status: 'WATCHED', watchedAt: { gte: since }, deletedAt: null },
    }),
    db.gameEntry.count({
      where: { userId, status: 'COMPLETED', completedAt: { gte: since }, deletedAt: null },
    }),
    db.gameSession.aggregate({
      where: { userId, startedAt: { gte: since } },
      _sum: { durationMin: true },
    }),
  ]);

  return {
    xpGained: xpAgg._sum.amount ?? 0,
    entriesAdded: gamesAdded + seriesAdded + moviesAdded,
    episodesWatched,
    moviesWatched,
    gamesCompleted,
    hoursPlayed: Math.round((hoursAgg._sum.durationMin ?? 0) / 60),
  };
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  // eslint-disable-next-line react-hooks/purity -- server component, runs once per request
  const nowMs = Date.now();
  const now = new Date(nowMs);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(nowMs - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(nowMs - 30 * 24 * 60 * 60 * 1000);

  // ── All core queries in parallel ──────────────────────────────────────────
  const [
    profile,
    streak,
    steamProfile,
    recentAchievements,
    friends,
    statsToday,
    statsWeek,
    statsMonth,
    globalRankingRaw,
    ownFeedRaw,
  ] = await Promise.all([
    db.profile.findUnique({ where: { userId }, select: { totalXp: true, level: true } }),
    db.streak.findUnique({ where: { userId }, select: { currentDays: true } }),
    db.steamProfile.findUnique({ where: { userId }, select: { steamId: true } }),
    db.userAchievement.findMany({
      where: { userId, unlockedAt: { not: null } },
      orderBy: { unlockedAt: 'desc' },
      take: 5,
      include: { achievement: true },
    }),
    getFriends(userId),
    getStats(userId, todayStart),
    getStats(userId, weekAgo),
    getStats(userId, monthAgo),
    db.profile.findMany({
      where: { visibility: 'PUBLIC' },
      orderBy: { totalXp: 'desc' },
      take: 5,
      include: { user: { select: { id: true, username: true, name: true, image: true } } },
    }),
    db.activity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { user: { select: { username: true, name: true, image: true } } },
    }),
  ]);

  // Friends feed (sequential: depends on friends list)
  const friendIds = friends.map((f) => f.id);
  const friendsFeedRaw =
    friendIds.length > 0
      ? await db.activity.findMany({
          where: { userId: { in: friendIds } },
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { user: { select: { username: true, name: true, image: true } } },
        })
      : [];

  // ── Serialize feed items for client components ────────────────────────────
  type RawActivity = {
    id: string;
    userId: string;
    type: string;
    mediaType: string | null;
    mediaTitle: string | null;
    mediaImage: string | null;
    xpGained: number;
    createdAt: Date;
    user: { username: string | null; name: string | null; image: string | null };
  };

  function serializeFeed(items: RawActivity[]): SerializedFeedItem[] {
    return items.map((item) => ({
      id: item.id,
      userId: item.userId,
      type: item.type,
      mediaType: item.mediaType,
      mediaTitle: item.mediaTitle,
      mediaImage: item.mediaImage,
      xpGained: item.xpGained,
      createdAtIso: item.createdAt.toISOString(),
      user: item.user,
    }));
  }

  const ownFeed = serializeFeed(ownFeedRaw as RawActivity[]);
  const friendsFeed = serializeFeed(friendsFeedRaw as RawActivity[]);

  // ── Rankings ─────────────────────────────────────────────────────────────
  const friendsRanking: RankingEntry[] = [...friends]
    .sort((a, b) => b.totalXp - a.totalXp)
    .slice(0, 5)
    .map((f) => ({
      userId: f.id,
      username: f.username,
      name: f.name,
      image: f.image,
      level: f.level,
      totalXp: f.totalXp,
    }));

  const globalRanking: RankingEntry[] = globalRankingRaw.map((p) => ({
    userId: p.user.id,
    username: p.user.username,
    name: p.user.name,
    image: p.user.image,
    level: p.level,
    totalXp: p.totalXp,
  }));

  // ── XP / level ────────────────────────────────────────────────────────────
  const totalXp = profile?.totalXp ?? 0;
  const streakDays = streak?.currentDays ?? 0;
  const progress = xpProgress(totalXp);

  // ── Riot data ─────────────────────────────────────────────────────────────
  const riotStats = await getRiotStats(userId);

  // ── Steam data ────────────────────────────────────────────────────────────
  const [steamStats, topGames, recentDbGames] = steamProfile
    ? await Promise.all([
        getSteamStats(userId),
        getSteamLibrary(userId, { limit: 20 }),
        db.steamLibraryEntry.findMany({
          where: { userId, lastPlayed: { not: null, gte: monthAgo } },
          include: { steamGame: true },
          orderBy: { lastPlayed: 'desc' },
          take: 20,
        }),
      ])
    : ([null, [], []] as const);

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

  const avgHoursPerGame =
    steamStats && steamStats.totalGames > 0
      ? Math.round(steamStats.totalHours / steamStats.totalGames)
      : null;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-10 px-6 py-6 overflow-x-hidden max-w-full pb-20 lg:pb-6">
      {/* ── SECTION 1: Hero ─────────────────────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-8">
          {/* Left: user identity + XP progress */}
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar className="h-16 w-16 shrink-0 lg:h-20 lg:w-20">
              <AvatarImage src={session?.user?.image ?? undefined} />
              <AvatarFallback className="bg-[var(--color-amber-muted)] text-primary font-display text-xl font-700 lg:text-2xl">
                {initials(session?.user?.name, session?.user?.username)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-800 tracking-tight truncate lg:text-3xl">
                Bienvenido, {displayName(session?.user?.name, session?.user?.username)}
              </h1>
              <p className="font-mono text-sm text-muted-foreground mt-0.5">
                Nivel {progress.level} · {totalXp.toLocaleString('es-AR')} XP
              </p>
              <div className="mt-2 max-w-xs">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {(progress.needed - progress.current).toLocaleString('es-AR')} XP para nivel{' '}
                  {progress.level + 1}
                </p>
              </div>
            </div>
          </div>

          {/* Right: 4 stats */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:shrink-0">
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
              { value: `${streakDays}d`, label: 'Racha' },
            ].map(({ value, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-0.5 text-center lg:items-start lg:text-left"
              >
                <span className="font-mono text-2xl font-medium leading-none tabular-nums lg:text-3xl">
                  {value}
                </span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Quick access ─────────────────────────────────────── */}
      <section>
        <QuickAccessCards locale={locale} />
      </section>

      {/* ── SECTION 3: Two-column layout ────────────────────────────────── */}
      <section>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left 60%: activity feed */}
          <div className="lg:col-span-3">
            <ActivityFeedPanel ownFeed={ownFeed} friendsFeed={friendsFeed} />
          </div>
          {/* Right 40%: stats + ranking stacked */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            <StatsPanel today={statsToday} week={statsWeek} month={statsMonth} />
            <RankingPanel
              friendsRanking={friendsRanking}
              globalRanking={globalRanking}
              locale={locale}
            />
          </div>
        </div>
      </section>

      {/* ── SECTIONS 4-6: Steam connected ─────────────────────────────── */}
      {steamProfile ? (
        <>
          {/* Section 4: Most played carousel */}
          {topCarouselEntries.length > 0 && (
            <section>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-600 tracking-tight">Más jugados</h2>
                {steamStats && (
                  <span className="font-mono text-xs text-muted-foreground shrink-0">
                    {steamStats.totalHours.toLocaleString('es-AR')}h en{' '}
                    {steamStats.totalGames.toLocaleString('es-AR')} juegos
                  </span>
                )}
              </div>
              <GameCarousel entries={topCarouselEntries} size="large" nowMs={nowMs} />
            </section>
          )}

          {/* Section 5: Recently played carousel */}
          {recentCarouselEntries.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-xl font-600 tracking-tight">
                Jugado recientemente
              </h2>
              <GameCarousel entries={recentCarouselEntries} size="medium" nowMs={nowMs} />
            </section>
          )}

          {/* Section 6: Steam stats row */}
          {steamStats && (
            <section>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Gamepad2 className="h-4 w-4" />
                    <span className="text-sm">Más jugado</span>
                  </div>
                  {steamStats.mostPlayedGame ? (
                    <>
                      <p className="font-display text-base font-600 truncate mt-1">
                        {steamStats.mostPlayedGame.name}
                      </p>
                      <span className="font-mono text-2xl font-medium text-primary">
                        {steamStats.mostPlayedGame.hours.toLocaleString('es-AR')}h
                      </span>
                    </>
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Flame className="h-4 w-4" />
                    <span className="text-sm">Última sesión</span>
                  </div>
                  {steamStats.mostRecentGame ? (
                    <>
                      {steamStats.mostRecentGame.headerImageUrl && (
                        <div className="relative mt-1 w-full overflow-hidden rounded bg-muted/50 aspect-[460/215]">
                          <Image
                            src={steamStats.mostRecentGame.headerImageUrl}
                            alt={steamStats.mostRecentGame.name}
                            fill
                            className="object-cover"
                            sizes="280px"
                          />
                        </div>
                      )}
                      <p className="font-display text-base font-600 truncate">
                        {steamStats.mostRecentGame.name}
                      </p>
                    </>
                  ) : (
                    <span className="font-mono text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Trophy className="h-4 w-4" />
                    <span className="text-sm">Promedio</span>
                  </div>
                  <span className="font-mono text-2xl font-medium text-primary mt-1">
                    {avgHoursPerGame !== null ? `${avgHoursPerGame}h` : '—'}
                  </span>
                  <span className="text-sm text-muted-foreground">por juego</span>
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        /* CTA banner when Steam is not connected */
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

      {/* ── SECTION 7: Riot Games ──────────────────────────────────────── */}
      {riotStats.account ? (
        <section>
          <h2 className="mb-4 font-display text-xl font-600 tracking-tight">Riot Games</h2>
          <RiotDashboardPanel
            data={{
              gameName: riotStats.account.gameName,
              tagLine: riotStats.account.tagLine,
              stats: riotStats.stats,
            }}
          />
        </section>
      ) : (
        <section>
          <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="text-3xl">🎮</span>
              <div>
                <p className="font-display text-base font-600">
                  Conectá Riot Games para ver tus stats
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  LoL, TFT y Valorant en un solo lugar.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link href={`/${locale}/settings?tab=connections`}>Conectar Riot</Link>
            </Button>
          </div>
        </section>
      )}

      {/* ── SECTION 8: Recent achievements ──────────────────────────────── */}
      {recentAchievements.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-600 tracking-tight">Logros recientes</h2>
          <div className="flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recentAchievements.map(({ id, achievement, unlockedAt }) => (
              <div
                key={id}
                className="flex shrink-0 items-center gap-2 rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-muted)] px-4 py-3"
              >
                <Trophy className="h-5 w-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate max-w-[160px]">{achievement.nameEs}</p>
                  <p className="font-mono text-xs text-primary">+{achievement.xpBonus} XP</p>
                </div>
                {unlockedAt && (
                  <span className="text-xs text-muted-foreground shrink-0">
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
