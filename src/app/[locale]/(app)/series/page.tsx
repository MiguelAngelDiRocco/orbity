import { Tv } from 'lucide-react';
import { auth } from '@/auth';
import { getSeries } from '@/lib/actions/library';
import { LibraryCard } from '@/components/library/library-card';

export default async function SeriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';
  const series = await getSeries(userId);

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Tv className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Series</h1>
        <span className="text-sm text-muted-foreground">({series.length})</span>
      </div>

      {series.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
          <Tv className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">
            Tu biblioteca de series está vacía. Buscá una serie para empezar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {series.map((s) => (
            <LibraryCard
              key={s.id}
              title={s.title}
              posterUrl={s.posterUrl}
              status={s.status}
              rating={s.rating}
              href={`/${locale}/series/${s.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
