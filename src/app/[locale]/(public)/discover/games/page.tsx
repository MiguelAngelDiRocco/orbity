import { Gamepad2 } from 'lucide-react';
import { auth } from '@/auth';
import {
  getPopularGames,
  getTopRatedGames,
  getNewReleases,
  getUpcomingGames,
  getIGDBGenres,
  igdbCoverUrl,
  type IGDBGame,
} from '@/lib/api/igdb';
import { db } from '@/lib/db';
import { GameCatalogClient, type GameCatalogItem } from '@/components/discover/game-catalog-client';

// ─── Normalizer ───────────────────────────────────────────────────────────────

function normGame(g: IGDBGame): GameCatalogItem {
  return {
    id: g.id,
    name: g.name,
    coverUrl: igdbCoverUrl(g.cover?.url),
    rating: g.aggregated_rating ?? g.rating ?? null,
    platformIds: g.platforms?.map((p) => p.id) ?? [],
    releaseTimestamp: g.first_release_date ?? null,
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DiscoverGamesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const registerHref = `/${locale}/register`;

  const [popularRaw, topRatedRaw, newReleasesRaw, upcomingRaw, genres] = (await Promise.allSettled([
    getPopularGames(),
    getTopRatedGames(),
    getNewReleases(),
    getUpcomingGames(),
    getIGDBGenres(),
  ]).then((results) => results.map((r) => (r.status === 'fulfilled' ? r.value : [])))) as [
    IGDBGame[],
    IGDBGame[],
    IGDBGame[],
    IGDBGame[],
    Array<{ id: number; name: string }>,
  ];

  // Hidden gems: high rating (≥85), not already in popular
  const popularIds = new Set(popularRaw.map((g) => g.id));
  const hiddenGemsRaw = topRatedRaw.filter(
    (g) => (g.aggregated_rating ?? 0) >= 85 && !popularIds.has(g.id),
  );

  // Merge new releases into popular (mark as new client-side via releaseTimestamp)
  // newReleasesRaw is used to enrich popular with recent games if needed
  const allPopularIds = new Set(popularRaw.map((g) => g.id));
  const extraNew = newReleasesRaw.filter((g) => !allPopularIds.has(g.id));
  const popularMerged = [...popularRaw, ...extraNew].slice(0, 20);

  // User stats (only when authenticated)
  let stats: { total: number; completed: number; favorites: number } | null = null;
  if (userId) {
    const [total, completed, favorites] = await Promise.all([
      db.gameEntry.count({ where: { userId, deletedAt: null } }),
      db.gameEntry.count({ where: { userId, status: 'COMPLETED', deletedAt: null } }),
      db.gameEntry.count({ where: { userId, rating: { gte: 9 }, deletedAt: null } }),
    ]);
    stats = { total, completed, favorites };
  }

  return (
    <div className="space-y-10 px-6 py-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Gamepad2 className="h-7 w-7 text-primary" />
        <h1 className="font-display text-3xl font-[700] tracking-tight">Catálogo de videojuegos</h1>
      </div>

      <GameCatalogClient
        popularGames={popularMerged.map(normGame)}
        topRatedGames={topRatedRaw.map(normGame)}
        hiddenGems={hiddenGemsRaw.slice(0, 10).map(normGame)}
        upcomingGames={upcomingRaw.map(normGame)}
        genres={genres}
        registerHref={registerHref}
        userId={userId}
        stats={stats}
      />
    </div>
  );
}
