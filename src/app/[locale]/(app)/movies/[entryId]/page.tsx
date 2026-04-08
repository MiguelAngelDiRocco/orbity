import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Film } from 'lucide-react';
import { auth } from '@/auth';
import { getMovieEntry } from '@/lib/actions/tracking';
import { MovieDetailForm } from '@/components/tracking/movie-detail-form';

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ locale: string; entryId: string }>;
}) {
  const { entryId } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const entry = await getMovieEntry(entryId, userId);
  if (!entry) notFound();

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
            <Film className="h-8 w-8 text-muted-foreground/30" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold">{entry.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">TMDB #{entry.tmdbId}</p>
        </div>
      </div>

      {/* Form */}
      <MovieDetailForm
        entry={{
          id: entry.id,
          userId: entry.userId,
          status: entry.status,
          rating: entry.rating,
          review: entry.review,
          watchedAt: entry.watchedAt,
        }}
      />
    </div>
  );
}
