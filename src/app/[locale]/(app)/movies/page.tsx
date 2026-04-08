import { Film } from 'lucide-react';
import { auth } from '@/auth';
import { getMovies } from '@/lib/actions/library';
import { LibraryCard } from '@/components/library/library-card';

export default async function MoviesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';
  const movies = await getMovies(userId);

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Film className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Películas</h1>
        <span className="text-sm text-muted-foreground">({movies.length})</span>
      </div>

      {movies.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
          <Film className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">
            Tu biblioteca de películas está vacía. Buscá una película para empezar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {movies.map((m) => (
            <LibraryCard
              key={m.id}
              title={m.title}
              posterUrl={m.posterUrl}
              status={m.status}
              rating={m.rating}
              href={`/${locale}/movies/${m.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
