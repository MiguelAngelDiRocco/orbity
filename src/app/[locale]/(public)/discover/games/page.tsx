import { Gamepad2 } from 'lucide-react';
import { auth } from '@/auth';
import { getPopularGames, getNewReleases, getTopRatedGames, igdbCoverUrl } from '@/lib/api/igdb';
import { SectionHeader } from '@/components/discover/section-header';
import { DiscoverCarousel } from '@/components/discover/discover-carousel';
import { GameDiscoverCard } from '@/components/discover/game-discover-card';

export default async function DiscoverGamesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const registerHref = `/${locale}/register`;

  const [popular, newReleases, topRated] = (await Promise.allSettled([
    getPopularGames(),
    getNewReleases(),
    getTopRatedGames(),
  ]).then((results) => results.map((r) => (r.status === 'fulfilled' ? r.value : [])))) as [
    Awaited<ReturnType<typeof getPopularGames>>,
    Awaited<ReturnType<typeof getNewReleases>>,
    Awaited<ReturnType<typeof getTopRatedGames>>,
  ];

  return (
    <div className="space-y-10 px-6 py-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Gamepad2 className="h-7 w-7 text-primary" />
        <h1 className="font-display text-3xl font-[700] tracking-tight">Videojuegos</h1>
      </div>

      {/* Popular this week */}
      {popular.length > 0 && (
        <section>
          <SectionHeader title="Populares ahora" />
          <DiscoverCarousel>
            {popular.slice(0, 10).map((game) => (
              <GameDiscoverCard
                key={game.id}
                id={game.id}
                name={game.name}
                coverUrl={igdbCoverUrl(game.cover?.url)}
                rating={game.aggregated_rating ?? game.rating ?? null}
                platforms={game.platforms?.map((p) => p.name) ?? []}
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </DiscoverCarousel>
        </section>
      )}

      {/* New releases */}
      {newReleases.length > 0 && (
        <section>
          <SectionHeader title="Recién lanzados" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {newReleases.slice(0, 10).map((game) => (
              <GameDiscoverCard
                key={game.id}
                id={game.id}
                name={game.name}
                coverUrl={igdbCoverUrl(game.cover?.url)}
                rating={game.aggregated_rating ?? game.rating ?? null}
                platforms={game.platforms?.map((p) => p.name) ?? []}
                badge="NUEVO"
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </div>
        </section>
      )}

      {/* Top rated */}
      {topRated.length > 0 && (
        <section>
          <SectionHeader title="Mejor valorados" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {topRated.slice(0, 10).map((game) => (
              <GameDiscoverCard
                key={game.id}
                id={game.id}
                name={game.name}
                coverUrl={igdbCoverUrl(game.cover?.url)}
                rating={game.aggregated_rating ?? game.rating ?? null}
                platforms={game.platforms?.map((p) => p.name) ?? []}
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {popular.length === 0 && newReleases.length === 0 && topRated.length === 0 && (
        <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground">
            No se pudo cargar el catálogo. Verificá que TWITCH_CLIENT_ID y TWITCH_CLIENT_SECRET
            estén configurados.
          </p>
        </div>
      )}
    </div>
  );
}
