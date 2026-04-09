'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Shuffle, X, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useDebounce } from '@/hooks/use-debounce';
import { DiscoverCarousel } from './discover-carousel';
import { GameDiscoverCard } from './game-discover-card';
import { FilterTabs } from './filter-tabs';
import { GenreFilterBar, type Genre } from './genre-filter-bar';

// ─── Types ────────────────────────────────────────────────────────────────────

export type GameCatalogItem = {
  id: number;
  name: string;
  coverUrl: string | null;
  rating: number | null; // IGDB 0-100
  platformIds: number[];
  releaseTimestamp: number | null; // unix seconds
};

type PlatformFilter = 'all' | 'pc' | 'ps' | 'xbox' | 'nintendo';
type UpcomingFilter = 'anticipated' | 'all' | 'pc' | 'ps' | 'xbox' | 'nintendo';

type UserStats = { total: number; completed: number; favorites: number } | null;

type Props = {
  popularGames: GameCatalogItem[];
  topRatedGames: GameCatalogItem[];
  hiddenGems: GameCatalogItem[];
  upcomingGames: GameCatalogItem[];
  genres: Genre[];
  registerHref: string;
  userId: string | null;
  stats: UserStats;
};

// ─── Platform config ─────────────────────────────────────────────────────────

const PLATFORM_ID_MAP: Record<PlatformFilter, number[] | null> = {
  all: null,
  pc: [6],
  ps: [48, 167],
  xbox: [49, 169],
  nintendo: [130],
};

// 'anticipated' maps to null (same as 'all') — shows closest releases
const UPCOMING_PLATFORM_MAP: Record<UpcomingFilter, number[] | null> = {
  anticipated: null,
  all: null,
  pc: [6],
  ps: [48, 167],
  xbox: [49, 169],
  nintendo: [130],
};

const PLATFORM_OPTIONS: { value: PlatformFilter; label: string }[] = [
  { value: 'all', label: '🎮 Todos' },
  { value: 'pc', label: '🖥 PC' },
  { value: 'ps', label: '🎮 PlayStation' },
  { value: 'xbox', label: '🟢 Xbox' },
  { value: 'nintendo', label: '🔴 Nintendo' },
];

const UPCOMING_OPTIONS: { value: UpcomingFilter; label: string }[] = [
  { value: 'anticipated', label: '🔥 Más Anticipados' },
  { value: 'all', label: '🎮 Todos' },
  { value: 'pc', label: '🖥 PC' },
  { value: 'ps', label: '🎮 PlayStation' },
  { value: 'xbox', label: '🟢 Xbox' },
  { value: 'nintendo', label: '🔴 Nintendo' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function filterByPlatform(items: GameCatalogItem[], ids: number[] | null): GameCatalogItem[] {
  if (!ids) return items;
  return items.filter((item) => item.platformIds.some((id) => ids.includes(id)));
}

function formatCountdown(releaseTimestamp: number): string {
  const days = Math.ceil((releaseTimestamp - Date.now() / 1000) / (60 * 60 * 24));
  if (days < 0) return 'Disponible';
  if (days === 0) return 'Hoy';
  if (days < 30) return `${days} días`;
  const months = Math.floor(days / 30);
  const remaining = days % 30;
  return remaining > 0 ? `${months}m ${remaining}d` : `${months}m`;
}

function isNewRelease(releaseTimestamp: number | null): boolean {
  if (!releaseTimestamp) return false;
  return Date.now() / 1000 - releaseTimestamp < 30 * 24 * 3600;
}

function getCurrentWeekRange(): string {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}

function GameGenreSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="w-full">
          <div className="aspect-[3/4] w-full animate-pulse rounded-lg bg-muted" />
        </div>
      ))}
    </div>
  );
}

// ─── Search types ─────────────────────────────────────────────────────────────

type SearchResult = {
  externalId: number;
  title: string;
  year: string | null;
  posterUrl: string | null;
};

// ─── Search bar ──────────────────────────────────────────────────────────────

function GameSearchBar({ registerHref, userId }: { registerHref: string; userId: string | null }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  // 'done' | 'unauthorized' | 'error' — no 'loading': derived from query vs debouncedQuery
  const [fetchStatus, setFetchStatus] = useState<'done' | 'unauthorized' | 'error'>('done');
  const [open, setOpen] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef<HTMLDivElement>(null);

  // Loading is derived: debounce hasn't settled yet
  const isLoading = query !== debouncedQuery && query.trim().length >= 2;
  // Dropdown only shows when debounced query is long enough
  const showDropdown = open && debouncedQuery.trim().length >= 2;

  // Close dropdown on outside click
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Fetch results — all setState calls are inside async callbacks (no sync setState in effect body)
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 2) return;

    let cancelled = false;
    fetch(`/api/search/games?q=${encodeURIComponent(q)}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setFetchStatus('unauthorized');
          setResults([]);
          setOpen(true);
          return;
        }
        const data = (await res.json()) as SearchResult[];
        if (cancelled) return;
        setResults(data);
        setFetchStatus('done');
        setOpen(true);
      })
      .catch(() => {
        if (!cancelled) {
          setFetchStatus('error');
          setOpen(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  return (
    <div ref={containerRef} className="relative w-full max-w-lg">
      {/* Input */}
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Buscar videojuegos..."
          className="w-full rounded-lg border border-border bg-card px-9 py-2.5 font-mono text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
        />
        {isLoading ? (
          <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-muted-foreground" />
        ) : query.length > 0 ? (
          <button
            onClick={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
            }}
            className="absolute right-3 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute top-full z-50 mt-1.5 w-full rounded-lg border border-border bg-card shadow-xl">
          {fetchStatus === 'unauthorized' && (
            <div className="px-4 py-3 text-center">
              <p className="text-xs text-muted-foreground">
                <a href={registerHref} className="text-primary hover:underline">
                  Registrate
                </a>{' '}
                para acceder a la búsqueda
              </p>
            </div>
          )}
          {fetchStatus === 'error' && (
            <p className="px-4 py-3 text-xs text-muted-foreground">
              Error al buscar. Intentá de nuevo.
            </p>
          )}
          {fetchStatus === 'done' && results.length === 0 && (
            <p className="px-4 py-3 text-xs text-muted-foreground">
              Sin resultados para &ldquo;{debouncedQuery}&rdquo;
            </p>
          )}
          {fetchStatus === 'done' && results.length > 0 && (
            <ul className="max-h-72 overflow-y-auto py-1">
              {results.map((r) => (
                <li key={r.externalId}>
                  <a
                    href={userId ? `#` : registerHref}
                    className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50"
                  >
                    <div className="relative h-10 w-8 shrink-0 overflow-hidden rounded bg-muted">
                      {r.posterUrl ? (
                        <Image
                          src={r.posterUrl}
                          alt={r.title}
                          fill
                          className="object-cover"
                          sizes="32px"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs">
                          🎮
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.title}</p>
                      {r.year && (
                        <p className="font-mono text-[10px] text-muted-foreground">{r.year}</p>
                      )}
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function GameCatalogClient({
  popularGames,
  topRatedGames,
  hiddenGems,
  upcomingGames,
  genres,
  registerHref,
  userId,
  stats,
}: Props) {
  const router = useRouter();

  const [popularFilter, setPopularFilter] = useState<PlatformFilter>('all');
  const [topRatedFilter, setTopRatedFilter] = useState<PlatformFilter>('all');
  const [hiddenGemsFilter, setHiddenGemsFilter] = useState<PlatformFilter>('all');
  const [upcomingFilter, setUpcomingFilter] = useState<UpcomingFilter>('anticipated');

  // ── genre filter ────────────────────────────────────────────────────────────
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [genreGames, setGenreGames] = useState<GameCatalogItem[]>([]);
  const [loadedGenreKey, setLoadedGenreKey] = useState<string | null>(null);
  const [genreError, setGenreError] = useState(false);

  const currentGenreKey = selectedGenre !== null ? String(selectedGenre) : null;
  const isLoadingGenre = currentGenreKey !== null && currentGenreKey !== loadedGenreKey;

  const activeGenreName = genres.find((g) => g.id === selectedGenre)?.name ?? null;

  useEffect(() => {
    if (!selectedGenre) return;

    const genreId = selectedGenre;
    let cancelled = false;

    fetch(`/api/discover?type=game&genre=${genreId}`)
      .then(async (res) => {
        if (cancelled) return;
        const data = (await res.json()) as Array<{
          id: number;
          name: string;
          coverUrl: string | null;
          rating: number | null;
          platformIds: number[];
          releaseTimestamp: number | null;
        }>;
        if (cancelled) return;
        setGenreGames(data.slice(0, 20));
        setLoadedGenreKey(String(genreId));
        setGenreError(false);
      })
      .catch(() => {
        if (!cancelled) {
          setGenreError(true);
          setLoadedGenreKey(String(genreId));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedGenre]);

  const weekRange = getCurrentWeekRange();

  const filteredPopular = filterByPlatform(popularGames, PLATFORM_ID_MAP[popularFilter]);
  const filteredTopRated = filterByPlatform(topRatedGames, PLATFORM_ID_MAP[topRatedFilter]);
  const filteredHiddenGems = filterByPlatform(hiddenGems, PLATFORM_ID_MAP[hiddenGemsFilter]);
  const filteredUpcoming = filterByPlatform(upcomingGames, UPCOMING_PLATFORM_MAP[upcomingFilter]);

  const isEmpty =
    popularGames.length === 0 && topRatedGames.length === 0 && upcomingGames.length === 0;

  function handleRandom() {
    const pool = popularGames.length > 0 ? popularGames : topRatedGames;
    // TODO: navigate to game detail page when available
    void pool;
    router.push(registerHref);
  }

  if (isEmpty) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-border bg-card">
        <p className="text-sm text-muted-foreground">
          No se pudo cargar el catálogo. Verificá que TWITCH_CLIENT_ID y TWITCH_CLIENT_SECRET estén
          configurados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* User stats badges (only when logged in) */}
      {stats && (
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'JUEGOS', value: stats.total },
            { label: 'COMPLETADOS', value: stats.completed },
            { label: 'FAVORITOS', value: stats.favorites },
          ].map(({ label, value }) => (
            <span
              key={label}
              className="rounded-full border border-border bg-card px-3 py-1 font-mono text-xs"
            >
              <span className="font-[600] text-foreground">{value}</span>{' '}
              <span className="text-muted-foreground">{label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Search + genre filter */}
      <div className="space-y-3">
        <GameSearchBar registerHref={registerHref} userId={userId} />
        <GenreFilterBar genres={genres} selectedGenre={selectedGenre} onChange={setSelectedGenre} />
      </div>

      {/* ── GENRE MODE: replaces all sections ────────────────────────────── */}
      {selectedGenre !== null ? (
        <section>
          <div className="mb-6">
            <h2 className="font-display text-xl font-[600] tracking-tight">
              🎭 Género: {activeGenreName}
            </h2>
          </div>

          {isLoadingGenre && <GameGenreSkeleton />}

          {!isLoadingGenre && genreError && (
            <p className="text-sm text-muted-foreground">
              No encontramos resultados para este género.
            </p>
          )}

          {!isLoadingGenre && !genreError && genreGames.length === 0 && (
            <p className="text-sm text-muted-foreground">Sin resultados para este género.</p>
          )}

          {!isLoadingGenre && !genreError && genreGames.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {genreGames.map((game) => (
                <GameDiscoverCard
                  key={game.id}
                  id={game.id}
                  name={game.name}
                  coverUrl={game.coverUrl}
                  rating={game.rating}
                  platformIds={game.platformIds}
                  registerHref={registerHref}
                  userId={userId}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* ── 1. Juegos de la semana ───────────────────────────────────────── */}
          {popularGames.length > 0 && (
            <section>
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-[600] tracking-tight">
                    🔥 Juegos de la semana
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{weekRange}</p>
                </div>
                <FilterTabs
                  options={PLATFORM_OPTIONS}
                  value={popularFilter}
                  onChange={setPopularFilter}
                />
              </div>
              {filteredPopular.length > 0 ? (
                <DiscoverCarousel>
                  {filteredPopular.map((game) => (
                    <GameDiscoverCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverUrl={game.coverUrl}
                      rating={game.rating}
                      platformIds={game.platformIds}
                      badge={isNewRelease(game.releaseTimestamp) ? 'NUEVO' : undefined}
                      badgeVariant="green"
                      registerHref={registerHref}
                      userId={userId}
                    />
                  ))}
                </DiscoverCarousel>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay juegos para esta plataforma esta semana.
                </p>
              )}
            </section>
          )}

          {/* ── 2. Mejor valorados ───────────────────────────────────────────── */}
          {topRatedGames.length > 0 && (
            <section>
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-xl font-[600] tracking-tight">
                  ⭐ Mejor valorados
                </h2>
                <FilterTabs
                  options={PLATFORM_OPTIONS}
                  value={topRatedFilter}
                  onChange={setTopRatedFilter}
                />
              </div>
              {filteredTopRated.length > 0 ? (
                <DiscoverCarousel>
                  {filteredTopRated.map((game) => (
                    <GameDiscoverCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverUrl={game.coverUrl}
                      rating={game.rating}
                      platformIds={game.platformIds}
                      registerHref={registerHref}
                      userId={userId}
                    />
                  ))}
                </DiscoverCarousel>
              ) : (
                <p className="text-sm text-muted-foreground">No hay juegos para esta plataforma.</p>
              )}
            </section>
          )}

          {/* ── 3. Joyas ocultas ─────────────────────────────────────────────── */}
          {hiddenGems.length >= 3 && (
            <section>
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-xl font-[600] tracking-tight">💎 Joyas ocultas</h2>
                <FilterTabs
                  options={PLATFORM_OPTIONS}
                  value={hiddenGemsFilter}
                  onChange={setHiddenGemsFilter}
                />
              </div>
              {filteredHiddenGems.length >= 3 ? (
                <DiscoverCarousel>
                  {filteredHiddenGems.map((game) => (
                    <GameDiscoverCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverUrl={game.coverUrl}
                      rating={game.rating}
                      platformIds={game.platformIds}
                      registerHref={registerHref}
                      userId={userId}
                    />
                  ))}
                </DiscoverCarousel>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay suficientes joyas para esta plataforma.
                </p>
              )}
            </section>
          )}

          {/* ── 4. Próximamente ──────────────────────────────────────────────── */}
          {upcomingGames.length > 0 && (
            <section>
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-xl font-[600] tracking-tight">🚀 Próximamente</h2>
                <FilterTabs
                  options={UPCOMING_OPTIONS}
                  value={upcomingFilter}
                  onChange={setUpcomingFilter}
                />
              </div>
              {filteredUpcoming.length > 0 ? (
                <DiscoverCarousel>
                  {filteredUpcoming.map((game) => (
                    <GameDiscoverCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverUrl={game.coverUrl}
                      rating={game.rating}
                      platformIds={game.platformIds}
                      badge="ANTICIPADO"
                      badgeVariant="orange"
                      countdown={
                        game.releaseTimestamp != null
                          ? formatCountdown(game.releaseTimestamp)
                          : undefined
                      }
                      registerHref={registerHref}
                      userId={userId}
                    />
                  ))}
                </DiscoverCarousel>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay próximos lanzamientos para esta plataforma.
                </p>
              )}
            </section>
          )}

          {/* ── 5. CTA: ¿No sabés qué jugar? ────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card px-6 py-10 text-center">
            <p className="mb-2 text-5xl">🎲</p>
            <h2 className="mb-1 font-display text-xl font-[600] tracking-tight">
              ¿No sabés qué jugar?
            </h2>
            <p className="mb-5 text-sm text-muted-foreground">Dejá que el destino decida</p>
            <button
              onClick={handleRandom}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-mono text-sm font-medium transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--color-amber)', color: 'black' }}
            >
              <Shuffle className="h-4 w-4" />
              Sorprendeme
            </button>
          </section>
        </>
      )}
    </div>
  );
}
