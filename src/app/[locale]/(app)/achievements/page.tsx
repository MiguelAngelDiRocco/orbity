import { Trophy } from 'lucide-react';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { AchievementCard } from '@/components/achievements/achievement-card';

const CATEGORY_LABELS: Record<string, string> = {
  MARATHONIST: 'Maratonista',
  COLLECTOR: 'Coleccionista',
  CRITIC: 'Crítico',
  SOCIAL: 'Social',
  STREAK: 'Rachas',
  EXPLORER: 'Explorador',
  COMPLETIONIST: 'Completista',
  SPEEDRUNNER: 'Speedrunner',
};

const CATEGORY_ORDER = [
  'EXPLORER',
  'COLLECTOR',
  'COMPLETIONIST',
  'MARATHONIST',
  'STREAK',
  'CRITIC',
  'SPEEDRUNNER',
  'SOCIAL',
];

export default async function AchievementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [achievements, userAchievements] = await Promise.all([
    db.achievement.findMany({ orderBy: [{ category: 'asc' }, { threshold: 'asc' }] }),
    db.userAchievement.findMany({ where: { userId } }),
  ]);

  const uaMap = new Map(userAchievements.map((ua) => [ua.achievementId, ua]));
  const unlockedCount = userAchievements.filter((ua) => ua.unlockedAt).length;

  // Group by category
  const grouped = new Map<string, typeof achievements>();
  for (const ach of achievements) {
    const list = grouped.get(ach.category) ?? [];
    list.push(ach);
    grouped.set(ach.category, list);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <Trophy className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Logros</h1>
        <span className="text-sm text-muted-foreground">
          {unlockedCount} / {achievements.length} desbloqueados
        </span>
      </div>

      <div className="space-y-8">
        {CATEGORY_ORDER.map((cat) => {
          const items = grouped.get(cat);
          if (!items?.length) return null;

          return (
            <section key={cat}>
              <h2 className="mb-3 text-lg font-semibold">{CATEGORY_LABELS[cat] ?? cat}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((ach) => {
                  const ua = uaMap.get(ach.id);
                  return (
                    <AchievementCard
                      key={ach.id}
                      name={locale === 'en' ? ach.nameEn : ach.nameEs}
                      description={locale === 'en' ? ach.descEn : ach.descEs}
                      rarity={ach.rarity}
                      xpBonus={ach.xpBonus}
                      unlocked={!!ua?.unlockedAt}
                      unlockedAt={ua?.unlockedAt}
                      progress={ua?.progress ?? 0}
                      threshold={ach.threshold}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
