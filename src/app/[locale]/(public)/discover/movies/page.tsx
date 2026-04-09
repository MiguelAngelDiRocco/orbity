import { Film } from 'lucide-react';
import { auth } from '@/auth';
import { getTrendingMovies, getUpcomingMovies, getTopRatedMovies, posterUrl } from '@/lib/api/tmdb';
import { SectionHeader } from '@/components/discover/section-header';
import { DiscoverCarousel } from '@/components/discover/discover-carousel';
import { MediaDiscoverCard } from '@/components/discover/media-discover-card';

export default async function DiscoverMoviesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const registerHref = `/${locale}/register`;

  const [trending, upcoming, topRated] = (await Promise.allSettled([
    getTrendingMovies('week'),
    getUpcomingMovies(),
    getTopRatedMovies(),
  ]).then((results) => results.map((r) => (r.status === 'fulfilled' ? r.value : [])))) as [
    Awaited<ReturnType<typeof getTrendingMovies>>,
    Awaited<ReturnType<typeof getUpcomingMovies>>,
    Awaited<ReturnType<typeof getTopRatedMovies>>,
  ];

  return (
    <div className="space-y-10 px-6 py-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Film className="h-7 w-7 text-primary" />
        <h1 className="font-display text-3xl font-[700] tracking-tight">Películas</h1>
      </div>

      {/* Trending this week */}
      {trending.length > 0 && (
        <section>
          <SectionHeader title="Tendencia esta semana" />
          <DiscoverCarousel>
            {trending.slice(0, 10).map((movie) => (
              <MediaDiscoverCard
                key={movie.id}
                id={movie.id}
                title={movie.title}
                year={movie.release_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(movie.poster_path)}
                rating={movie.vote_average ?? null}
                mediaType="movie"
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </DiscoverCarousel>
        </section>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <section>
          <SectionHeader title="Próximamente" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {upcoming.slice(0, 10).map((movie) => (
              <MediaDiscoverCard
                key={movie.id}
                id={movie.id}
                title={movie.title}
                year={movie.release_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(movie.poster_path)}
                rating={movie.vote_average ?? null}
                mediaType="movie"
                badge="PRONTO"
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
          <SectionHeader title="Mejor valoradas" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {topRated.slice(0, 10).map((movie) => (
              <MediaDiscoverCard
                key={movie.id}
                id={movie.id}
                title={movie.title}
                year={movie.release_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(movie.poster_path)}
                rating={movie.vote_average ?? null}
                mediaType="movie"
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {trending.length === 0 && upcoming.length === 0 && topRated.length === 0 && (
        <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground">
            No se pudo cargar el catálogo. Verificá que TMDB_ACCESS_TOKEN esté configurado.
          </p>
        </div>
      )}
    </div>
  );
}
