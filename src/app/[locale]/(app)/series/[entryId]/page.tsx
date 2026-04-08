import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Tv } from 'lucide-react';
import { auth } from '@/auth';
import { getSeriesEntry } from '@/lib/actions/tracking';
import { getTV } from '@/lib/api/tmdb';
import { SeriesDetailForm } from '@/components/tracking/series-detail-form';
import { EpisodeChecklist } from '@/components/tracking/episode-checklist';
import { Separator } from '@/components/ui/separator';

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ locale: string; entryId: string }>;
}) {
  const { entryId } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const entry = await getSeriesEntry(entryId, userId);
  if (!entry) notFound();

  // Fetch season/episode data from TMDB
  let seasons: Array<{
    season_number: number;
    name: string;
    episodes: Array<{ episode_number: number; season_number: number; name: string }>;
  }> = [];

  try {
    const tvShow = await getTV(entry.tmdbId);
    if (tvShow.number_of_seasons) {
      const { getTVSeason } = await import('@/lib/api/tmdb');
      const seasonPromises = Array.from({ length: tvShow.number_of_seasons }, (_, i) =>
        getTVSeason(entry.tmdbId, i + 1).catch(() => null),
      );
      const seasonResults = await Promise.all(seasonPromises);

      seasons = seasonResults
        .filter((s): s is NonNullable<typeof s> => s !== null)
        .map((s) => ({
          season_number: s.season_number,
          name: s.name,
          episodes: (s.episodes ?? []).map((e) => ({
            episode_number: e.episode_number,
            season_number: e.season_number,
            name: e.name,
          })),
        }));
    }
  } catch {
    // TMDB fetch may fail — show page without episode data
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      {/* Header */}
      <div className="mb-6 flex gap-4">
        {entry.posterUrl ? (
          <div className="relative h-36 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
            <Image
              src={entry.posterUrl}
              alt={entry.title}
              fill
              className="object-cover"
              sizes="96px"
            />
          </div>
        ) : (
          <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Tv className="h-8 w-8 text-muted-foreground/30" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold">{entry.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">TMDB #{entry.tmdbId}</p>
        </div>
      </div>

      {/* Form */}
      <SeriesDetailForm
        entry={{
          id: entry.id,
          userId: entry.userId,
          status: entry.status,
          rating: entry.rating,
          review: entry.review,
        }}
      />

      {/* Episodes */}
      {seasons.length > 0 && (
        <>
          <Separator className="my-6" />
          <h2 className="mb-4 text-lg font-semibold">Episodios</h2>
          <EpisodeChecklist
            seriesEntryId={entry.id}
            userId={userId}
            seasons={seasons}
            watchedEpisodes={entry.episodes}
          />
        </>
      )}
    </div>
  );
}
