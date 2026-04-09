import { Tv } from 'lucide-react';
import { auth } from '@/auth';
import { getTrendingTV, getAiringTodayTV, getTopRatedTV, posterUrl } from '@/lib/api/tmdb';
import { SectionHeader } from '@/components/discover/section-header';
import { DiscoverCarousel } from '@/components/discover/discover-carousel';
import { MediaDiscoverCard } from '@/components/discover/media-discover-card';

export default async function DiscoverSeriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const registerHref = `/${locale}/register`;

  const [trending, airingToday, topRated] = (await Promise.allSettled([
    getTrendingTV('week'),
    getAiringTodayTV(),
    getTopRatedTV(),
  ]).then((results) => results.map((r) => (r.status === 'fulfilled' ? r.value : [])))) as [
    Awaited<ReturnType<typeof getTrendingTV>>,
    Awaited<ReturnType<typeof getAiringTodayTV>>,
    Awaited<ReturnType<typeof getTopRatedTV>>,
  ];

  return (
    <div className="space-y-10 px-6 py-8 pb-20 lg:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Tv className="h-7 w-7 text-primary" />
        <h1 className="font-display text-3xl font-[700] tracking-tight">Series</h1>
      </div>

      {/* Trending this week */}
      {trending.length > 0 && (
        <section>
          <SectionHeader title="Tendencia esta semana" />
          <DiscoverCarousel>
            {trending.slice(0, 10).map((show) => (
              <MediaDiscoverCard
                key={show.id}
                id={show.id}
                title={show.name}
                year={show.first_air_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(show.poster_path)}
                rating={show.vote_average ?? null}
                mediaType="tv"
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </DiscoverCarousel>
        </section>
      )}

      {/* Airing today */}
      {airingToday.length > 0 && (
        <section>
          <SectionHeader title="Al aire hoy" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {airingToday.slice(0, 10).map((show) => (
              <MediaDiscoverCard
                key={show.id}
                id={show.id}
                title={show.name}
                year={show.first_air_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(show.poster_path)}
                rating={show.vote_average ?? null}
                mediaType="tv"
                badge="HOY"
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
            {topRated.slice(0, 10).map((show) => (
              <MediaDiscoverCard
                key={show.id}
                id={show.id}
                title={show.name}
                year={show.first_air_date?.split('-')[0] ?? null}
                posterUrl={posterUrl(show.poster_path)}
                rating={show.vote_average ?? null}
                mediaType="tv"
                registerHref={registerHref}
                userId={userId}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {trending.length === 0 && airingToday.length === 0 && topRated.length === 0 && (
        <div className="flex min-h-[40vh] items-center justify-center rounded-lg border border-border bg-card">
          <p className="text-sm text-muted-foreground">
            No se pudo cargar el catálogo. Verificá que TMDB_ACCESS_TOKEN esté configurado.
          </p>
        </div>
      )}
    </div>
  );
}
