import { LayoutDashboard, Search } from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/auth';
import { getFeed } from '@/lib/actions/feed';
import { ActivityCard } from '@/components/feed/activity-card';
import { Button } from '@/components/ui/button';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const { items } = await getFeed(userId, 30);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <LayoutDashboard className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Dashboard</h1>
      </div>

      {items.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
          <LayoutDashboard className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">
            Tu feed está vacío. Agregá juegos, series o películas para ver actividad acá.
          </p>
          <Button asChild>
            <Link href={`/${locale}/games`}>
              <Search className="mr-2 h-4 w-4" />
              Explorar
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <ActivityCard
              key={item.id}
              type={item.type}
              mediaTitle={item.mediaTitle}
              mediaImage={item.mediaImage}
              xpGained={item.xpGained}
              createdAt={item.createdAt}
              user={item.user}
              metadata={item.metadata}
            />
          ))}
        </div>
      )}
    </div>
  );
}
