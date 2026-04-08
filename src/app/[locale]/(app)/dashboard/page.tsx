import { Search, Flame, Gamepad2, Tv, Film, Zap, Clock, MonitorPlay, Settings } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { getFeed } from '@/lib/actions/feed';
import { getSteamStats, getSteamLibrary, getRecentlyPlayedFromApi } from '@/lib/actions/steam';
import { ActivityCard } from '@/components/feed/activity-card';
import { Button } from '@/components/ui/button';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [{ items }, profile, streak, steamProfile] = await Promise.all([
    getFeed(userId, 30),
    db.profile.findUnique({ where: { userId }, select: { totalXp: true, level: true } }),
    db.streak.findUnique({ where: { userId }, select: { currentDays: true } }),
    db.steamProfile.findUnique({ where: { userId }, select: { steamId: true } }),
  ]);

  const level = profile?.level ?? 1;
  const totalXp = profile?.totalXp ?? 0;
  const streakDays = streak?.currentDays ?? 0;

  // Steam data (only if connected)
  const [steamStats, mostPlayedGames, recentGames] = steamProfile
    ? await Promise.all([
        getSteamStats(userId),
        getSteamLibrary(userId, { limit: 6 }),
        getRecentlyPlayedFromApi(userId),
      ])
    : [null, [], []];

  return (
    <div className="p-6">
      {/* Weekly stats row */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Zap, label: 'XP Total', value: totalXp.toLocaleString(), accent: true },
          { icon: Flame, label: 'Racha', value: `${streakDays}d` },
          { icon: Gamepad2, label: 'Nivel', value: level.toString() },
          { icon: Tv, label: 'Actividades', value: items.length.toString() },
        ].map(({ icon: Icon, label, value, accent }) => (
          <div
            key={label}
            className={`flex flex-col gap-1 rounded-lg border p-4 ${accent ? 'border-l-2 border-l-primary border-border' : 'border-border'} bg-card`}
          >
            <div className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <p className="font-mono text-2xl font-medium tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: Feed + Steam */}
        <div className="space-y-8">
          {/* Activity feed */}
          <div>
            <h2 className="mb-4 font-display text-lg font-700">Actividad reciente</h2>
            {items.length === 0 ? (
              <div className="flex min-h-[30vh] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-card p-8 text-center">
                <Film className="h-10 w-10 text-muted-foreground/20" />
                <p className="text-sm text-muted-foreground">
                  Tu feed está vacío. Agregá juegos, series o películas para ver actividad acá.
                </p>
                <Button size="sm" asChild>
                  <Link href={`/${locale}/games`}>
                    <Search className="mr-2 h-3.5 w-3.5" />
                    Explorar
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {items.map((item) => (
                  <ActivityCard
                    key={item.id}
                    type={item.type}
                    mediaTitle={item.mediaTitle}
                    mediaImage={item.mediaImage}
                    xpGained={item.xpGained}
                    createdAt={item.createdAt}
                    user={item.user}
                    metadata={item.metadata}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Steam section */}
          {!steamProfile ? (
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <Gamepad2 className="h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Conectá tu cuenta de Steam</p>
                  <p className="text-xs text-muted-foreground">
                    Importá tu biblioteca y horas de juego automáticamente.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href={`/${locale}/settings`}>
                  <Settings className="h-3.5 w-3.5" />
                  Conectar
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Steam stats row */}
              {steamStats && (
                <div>
                  <h2 className="mb-4 font-display text-lg font-700">Steam</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        icon: Gamepad2,
                        label: 'Juegos',
                        value: steamStats.totalGames.toLocaleString(),
                      },
                      {
                        icon: Clock,
                        label: 'Horas totales',
                        value: `${steamStats.totalHours.toLocaleString()}h`,
                      },
                      {
                        icon: MonitorPlay,
                        label: 'Últimas 2 sem.',
                        value: `${steamStats.hours2Weeks}h`,
                      },
                      {
                        icon: Zap,
                        label: 'Más jugado',
                        value: steamStats.mostPlayedGame
                          ? `${steamStats.mostPlayedGame.hours}h`
                          : '—',
                      },
                    ].map(({ icon: Icon, label, value }) => (
                      <div
                        key={label}
                        className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4"
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{label}</span>
                        </div>
                        <p className="font-mono text-2xl font-medium tabular-nums">{value}</p>
                      </div>
                    ))}
                  </div>
                  {steamStats.mostPlayedGame && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Más jugado:{' '}
                      <span className="font-medium text-foreground">
                        {steamStats.mostPlayedGame.name}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Most played carousel */}
              {mostPlayedGames.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Más jugados</h3>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {mostPlayedGames.map((entry) => (
                      <div key={entry.id} className="shrink-0">
                        <div className="relative h-16 w-28 overflow-hidden rounded-md bg-muted/50">
                          {entry.steamGame.headerImageUrl && (
                            <Image
                              src={entry.steamGame.headerImageUrl}
                              alt={entry.steamGame.name}
                              fill
                              className="object-cover"
                              sizes="112px"
                            />
                          )}
                        </div>
                        <p className="mt-1 max-w-[7rem] truncate text-xs font-medium">
                          {entry.steamGame.name}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {Math.round(entry.playtimeForever / 60)}h
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recently played carousel */}
              {recentGames.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Jugados recientemente</h3>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {recentGames.map((game) => {
                      const headerUrl = `https://cdn.akamai.steamstatic.com/steam/apps/${game.appid}/header.jpg`;
                      return (
                        <div key={game.appid} className="shrink-0">
                          <div className="relative h-16 w-28 overflow-hidden rounded-md bg-muted/50">
                            <Image
                              src={headerUrl}
                              alt={game.name}
                              fill
                              className="object-cover"
                              sizes="112px"
                            />
                          </div>
                          <p className="mt-1 max-w-[7rem] truncate text-xs font-medium">
                            {game.name}
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            {Math.round(game.playtime_2weeks / 60)}h esta semana
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: sidebar widgets */}
        <div className="hidden space-y-4 lg:block">
          {/* Streak */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-1 text-xs text-muted-foreground">Racha actual</p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-4xl font-medium text-primary">{streakDays}</span>
              <span className="text-sm text-muted-foreground">días</span>
            </div>
          </div>

          {/* Level */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-1 text-xs text-muted-foreground">Nivel</p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-4xl font-medium">{level}</span>
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {totalXp.toLocaleString()} XP
            </p>
          </div>

          {/* Steam most recent */}
          {steamStats?.mostRecentGame && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="mb-2 text-xs text-muted-foreground">Último juego Steam</p>
              {steamStats.mostRecentGame.headerImageUrl && (
                <div className="relative mb-2 h-14 w-full overflow-hidden rounded bg-muted/50">
                  <Image
                    src={steamStats.mostRecentGame.headerImageUrl}
                    alt={steamStats.mostRecentGame.name}
                    fill
                    className="object-cover"
                    sizes="280px"
                  />
                </div>
              )}
              <p className="truncate text-sm font-medium">{steamStats.mostRecentGame.name}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
