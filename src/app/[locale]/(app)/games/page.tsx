import { Gamepad2 } from 'lucide-react';
import { auth } from '@/auth';
import { getGames } from '@/lib/actions/library';
import { LibraryCard } from '@/components/library/library-card';

export default async function GamesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';
  const games = await getGames(userId);

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Gamepad2 className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Juegos</h1>
        <span className="text-sm text-muted-foreground">({games.length})</span>
      </div>

      {games.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
          <Gamepad2 className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">
            Tu biblioteca de juegos está vacía. Buscá un juego para empezar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {games.map((game) => (
            <LibraryCard
              key={game.id}
              title={game.title}
              posterUrl={game.coverUrl}
              status={game.status}
              rating={game.rating}
              sub={game.totalMinutes > 0 ? `${Math.round(game.totalMinutes / 60)}h` : undefined}
              href={`/${locale}/games/${game.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
