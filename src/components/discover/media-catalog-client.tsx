'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Shuffle } from 'lucide-react';
import { SectionHeader } from './section-header';
import { DiscoverCarousel } from './discover-carousel';
import { MediaDiscoverCard } from './media-discover-card';
import { FilterTabs } from './filter-tabs';
import { GenreFilterBar, type Genre } from './genre-filter-bar';

// ─── Types ────────────────────────────────────────────────────────────────────

export type MediaItem = {
  id: number;
  title: string;
  year: string | null;
  posterUrl: string | null;
  rating: number | null;
  mediaType: 'tv' | 'movie';
  releaseDate: string | null;
};

type GlobalFilter = 'all' | 'tv' | 'movie';
type MediaFilter = 'tv' | 'movie';

type Props = {
  trendingAll: MediaItem[];
  trendingTV: MediaItem[];
  trendingMovies: MediaItem[];
  topRatedTV: MediaItem[];
  topRatedMovies: MediaItem[];
  airingToday: MediaItem[];
  upcomingMovies: MediaItem[];
  hiddenGemsTV: MediaItem[];
  hiddenGemsMovies: MediaItem[];
  tvGenres: Genre[];
  movieGenres: Genre[];
  registerHref: string;
  userId: string | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getUpcomingBadge(
  releaseDate: string | null,
): { label: string; variant: 'amber' | 'muted' } | undefined {
  if (!releaseDate) return undefined;
  const today = new Date();
  const release = new Date(releaseDate);
  const diffDays = (release.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < -1) return undefined;
  const label = release.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return { label, variant: diffDays <= 7 ? 'amber' : 'muted' };
}

function CardSkeleton() {
  return (
    <div className="w-[130px] shrink-0 sm:w-40">
      <div className="aspect-[2/3] w-full animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export function MediaCatalogClient({
  trendingAll,
  trendingTV,
  trendingMovies,
  topRatedTV,
  topRatedMovies,
  airingToday,
  upcomingMovies,
  hiddenGemsTV,
  hiddenGemsMovies,
  tvGenres,
  movieGenres,
  registerHref,
  userId,
}: Props) {
  const router = useRouter();

  // ── catalog filters ──────────────────────────────────────────────────────
  const [globalFilter, setGlobalFilter] = useState<GlobalFilter>('all');
  const [topRatedFilter, setTopRatedFilter] = useState<MediaFilter>('tv');
  const [hiddenGemsFilter, setHiddenGemsFilter] = useState<MediaFilter>('tv');

  // ── genre filter ──────────────────────────────────────────────────────────
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [genreItems, setGenreItems] = useState<MediaItem[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [genreError, setGenreError] = useState(false);

  // Derive loading: key changed but result not yet loaded
  const currentKey = selectedGenre !== null ? `${selectedGenre}-${globalFilter}` : null;
  const isLoadingGenre = currentKey !== null && currentKey !== loadedKey;

  // Deduped genres for the bar
  const allGenres = useMemo(() => {
    const seen = new Set<number>();
    return [...tvGenres, ...movieGenres].filter((g) => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  }, [tvGenres, movieGenres]);

  const activeGenreName = allGenres.find((g) => g.id === selectedGenre)?.name ?? null;

  // Fetch genre results — all setState inside async callbacks (no sync setState in effect)
  useEffect(() => {
    if (!selectedGenre) return;

    const genreId = selectedGenre;
    const filter = globalFilter;
    let cancelled = false;

    const fetches: Promise<Response>[] = [];
    if (filter === 'all' || filter === 'tv') {
      fetches.push(fetch(`/api/discover?type=tv&genre=${genreId}`));
    }
    if (filter === 'all' || filter === 'movie') {
      fetches.push(fetch(`/api/discover?type=movie&genre=${genreId}`));
    }

    Promise.all(fetches)
      .then(async (responses) => {
        if (cancelled) return;
        const arrays = await Promise.all(responses.map((r) => r.json() as Promise<MediaItem[]>));
        if (cancelled) return;
        setGenreItems(arrays.flat().slice(0, 20));
        setLoadedKey(`${genreId}-${filter}`);
        setGenreError(false);
      })
      .catch(() => {
        if (!cancelled) {
          setGenreError(true);
          setLoadedKey(`${genreId}-${filter}`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedGenre, globalFilter]);

  // ── catalog derived ───────────────────────────────────────────────────────
  const trendingItems =
    globalFilter === 'tv' ? trendingTV : globalFilter === 'movie' ? trendingMovies : trendingAll;
  const topRatedItems = topRatedFilter === 'tv' ? topRatedTV : topRatedMovies;
  const hiddenGemsItems = hiddenGemsFilter === 'tv' ? hiddenGemsTV : hiddenGemsMovies;
  const showAiringToday = globalFilter === 'all' || globalFilter === 'tv';
  const showUpcoming = globalFilter === 'all' || globalFilter === 'movie';
  const hasHiddenGems = hiddenGemsTV.length >= 3 || hiddenGemsMovies.length >= 3;

  const isEmpty =
    trendingAll.length === 0 &&
    topRatedTV.length === 0 &&
    airingToday.length === 0 &&
    upcomingMovies.length === 0;

  function handleRandom() {
    const pool = trendingAll.length > 0 ? trendingAll : [...trendingTV, ...trendingMovies];
    if (pool.length === 0) {
      router.push(registerHref);
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    void pick; // TODO: navigate to detail page when available
    router.push(registerHref);
  }

  if (isEmpty) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-border bg-card">
        <p className="text-sm text-muted-foreground">
          No se pudo cargar el catálogo. Verificá que TMDB_ACCESS_TOKEN esté configurado.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* ── Filters header ───────────────────────────────────────────────── */}
      <div className="space-y-3">
        <FilterTabs
          options={[
            { value: 'all' as GlobalFilter, label: 'Todo' },
            { value: 'tv' as GlobalFilter, label: '📺 Series' },
            { value: 'movie' as GlobalFilter, label: '🎬 Películas' },
          ]}
          value={globalFilter}
          onChange={(v) => {
            setGlobalFilter(v);
            // Reset loaded key so genre re-fetches with new filter
            if (selectedGenre) setLoadedKey(null);
          }}
        />
        <GenreFilterBar
          genres={allGenres}
          selectedGenre={selectedGenre}
          onChange={setSelectedGenre}
        />
      </div>

      {/* ── GENRE MODE: replaces all sections ────────────────────────────── */}
      {selectedGenre !== null ? (
        <section>
          <div className="mb-6">
            <h2 className="font-display text-xl font-[600] tracking-tight">
              🎭 Género: {activeGenreName}
            </h2>
          </div>

          {isLoadingGenre && (
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 6 }, (_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          )}

          {!isLoadingGenre && genreError && (
            <p className="text-sm text-muted-foreground">
              No encontramos resultados para este género.
            </p>
          )}

          {!isLoadingGenre && !genreError && genreItems.length === 0 && (
            <p className="text-sm text-muted-foreground">Sin resultados para este género.</p>
          )}

          {!isLoadingGenre && !genreError && genreItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {genreItems.map((item) => (
                <MediaDiscoverCard
                  key={`${item.mediaType}-${item.id}`}
                  id={item.id}
                  title={item.title}
                  year={item.year}
                  posterUrl={item.posterUrl}
                  rating={item.rating}
                  mediaType={item.mediaType}
                  registerHref={registerHref}
                  userId={userId}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* ── 1. Tendencias esta semana ─────────────────────────────────── */}
          {trendingItems.length > 0 && (
            <section>
              <div className="mb-4">
                <h2 className="font-display text-xl font-[600] tracking-tight">
                  🔥 Tendencias esta semana
                </h2>
              </div>
              <DiscoverCarousel>
                {trendingItems.map((item) => (
                  <MediaDiscoverCard
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    year={item.year}
                    posterUrl={item.posterUrl}
                    rating={item.rating}
                    mediaType={item.mediaType}
                    registerHref={registerHref}
                    userId={userId}
                  />
                ))}
              </DiscoverCarousel>
            </section>
          )}

          {/* ── 2. Mejor valoradas ───────────────────────────────────────── */}
          {(topRatedTV.length > 0 || topRatedMovies.length > 0) && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-[600] tracking-tight">
                  ⭐ Mejor valoradas
                </h2>
                <FilterTabs
                  options={[
                    { value: 'tv' as MediaFilter, label: '📺 Series' },
                    { value: 'movie' as MediaFilter, label: '🎬 Películas' },
                  ]}
                  value={topRatedFilter}
                  onChange={setTopRatedFilter}
                />
              </div>
              <DiscoverCarousel>
                {topRatedItems.map((item) => (
                  <MediaDiscoverCard
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    year={item.year}
                    posterUrl={item.posterUrl}
                    rating={item.rating}
                    mediaType={item.mediaType}
                    registerHref={registerHref}
                    userId={userId}
                  />
                ))}
              </DiscoverCarousel>
            </section>
          )}

          {/* ── 3. Al aire hoy ───────────────────────────────────────────── */}
          {showAiringToday && airingToday.length > 0 && (
            <section>
              <SectionHeader title="📅 Al aire hoy" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {airingToday.slice(0, 10).map((item) => (
                  <MediaDiscoverCard
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    year={item.year}
                    posterUrl={item.posterUrl}
                    rating={item.rating}
                    mediaType={item.mediaType}
                    badge="HOY"
                    badgeVariant="amber"
                    registerHref={registerHref}
                    userId={userId}
                  />
                ))}
              </div>
            </section>
          )}

          {/* ── 4. Próximamente ──────────────────────────────────────────── */}
          {showUpcoming && upcomingMovies.length > 0 && (
            <section>
              <SectionHeader title="🚀 Próximamente" />
              <DiscoverCarousel>
                {upcomingMovies.map((item) => {
                  const upcomingBadge = getUpcomingBadge(item.releaseDate);
                  return (
                    <MediaDiscoverCard
                      key={item.id}
                      id={item.id}
                      title={item.title}
                      year={item.year}
                      posterUrl={item.posterUrl}
                      rating={item.rating}
                      mediaType={item.mediaType}
                      badge={upcomingBadge?.label}
                      badgeVariant={upcomingBadge?.variant}
                      registerHref={registerHref}
                      userId={userId}
                    />
                  );
                })}
              </DiscoverCarousel>
            </section>
          )}

          {/* ── 5. Joyas ocultas ─────────────────────────────────────────── */}
          {hasHiddenGems && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-[600] tracking-tight">💎 Joyas ocultas</h2>
                <FilterTabs
                  options={[
                    { value: 'tv' as MediaFilter, label: '📺 Series' },
                    { value: 'movie' as MediaFilter, label: '🎬 Películas' },
                  ]}
                  value={hiddenGemsFilter}
                  onChange={setHiddenGemsFilter}
                />
              </div>
              {hiddenGemsItems.length >= 3 ? (
                <DiscoverCarousel>
                  {hiddenGemsItems.map((item) => (
                    <MediaDiscoverCard
                      key={item.id}
                      id={item.id}
                      title={item.title}
                      year={item.year}
                      posterUrl={item.posterUrl}
                      rating={item.rating}
                      mediaType={item.mediaType}
                      registerHref={registerHref}
                      userId={userId}
                    />
                  ))}
                </DiscoverCarousel>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay suficientes joyas para este filtro.
                </p>
              )}
            </section>
          )}

          {/* ── 6. CTA: ¿No sabés qué ver? ───────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card px-6 py-10 text-center">
            <p className="mb-2 text-5xl">🎲</p>
            <h2 className="mb-1 font-display text-xl font-[600] tracking-tight">
              ¿No sabés qué ver?
            </h2>
            <p className="mb-5 text-sm text-muted-foreground">Dejá que el destino decida</p>
            <button
              onClick={handleRandom}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-mono text-sm font-medium transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--color-amber)', color: 'black' }}
            >
              <Shuffle className="h-4 w-4" />
              Elegir al azar
            </button>
          </section>
        </>
      )}
    </div>
  );
}
