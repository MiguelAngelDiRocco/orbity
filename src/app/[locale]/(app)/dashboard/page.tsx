import { Search, Flame, Gamepad2, Tv, Film, Zap } from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { getFeed } from '@/lib/actions/feed';
import { ActivityCard } from '@/components/feed/activity-card';
import { Button } from '@/components/ui/button';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [{ items }, profile, streak] = await Promise.all([
    getFeed(userId, 30),
    db.profile.findUnique({ where: { userId }, select: { totalXp: true, level: true } }),
    db.streak.findUnique({ where: { userId }, select: { currentDays: true } }),
  ]);

  const level = profile?.level ?? 1;
  const totalXp = profile?.totalXp ?? 0;
  const streakDays = streak?.currentDays ?? 0;

  return (
    <div className="p-6">
      {/* Weekly stats row */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Zap, label: 'XP Total', value: totalXp.toLocaleString(), accent: true },
          { icon: Flame, label: 'Racha', value: `${streakDays}d` },
          { icon: Gamepad2, label: 'Nivel', value: level.toString() },
          { icon: Tv, label: 'Actividades', value: items.length.toString() },
        ].map(({ icon: Icon, label, value, accent }) => (
          <div
            key={label}
            className={`flex flex-col gap-1 rounded-lg border p-4 ${accent ? 'border-l-2 border-l-primary border-border' : 'border-border'} bg-card`}
          >
            <div className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <p className="font-mono text-2xl font-medium tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: Feed */}
        <div>
          <h2 className="mb-4 font-display text-lg font-700">Actividad reciente</h2>
          {items.length === 0 ? (
            <div className="flex min-h-[30vh] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-card p-8 text-center">
              <Film className="h-10 w-10 text-muted-foreground/20" />
              <p className="text-sm text-muted-foreground">
                Tu feed está vacío. Agregá juegos, series o películas para ver actividad acá.
              </p>
              <Button size="sm" asChild>
                <Link href={`/${locale}/games`}>
                  <Search className="mr-2 h-3.5 w-3.5" />
                  Explorar
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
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

        {/* Right: sidebar widgets */}
        <div className="hidden space-y-4 lg:block">
          {/* Streak */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-1 text-xs text-muted-foreground">Racha actual</p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-4xl font-medium text-primary">{streakDays}</span>
              <span className="text-sm text-muted-foreground">días</span>
            </div>
          </div>

          {/* Level */}
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-1 text-xs text-muted-foreground">Nivel</p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-4xl font-medium">{level}</span>
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {totalXp.toLocaleString()} XP
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
