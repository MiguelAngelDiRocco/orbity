import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { getTranslations, getLocale } from 'next-intl/server';
import { xpProgress } from '@/lib/xp';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { LevelProgress } from '@/components/profile/level-progress';
import { StatCard } from '@/components/profile/stat-card';
import { Flame, Gamepad2, Tv, Film, Pencil, Trophy } from 'lucide-react';

export default async function ProfilePage() {
  const [t, locale, session] = await Promise.all([getTranslations('profile'), getLocale(), auth()]);

  if (!session?.user?.id) {
    redirect(`/${locale}/login`);
  }

  const userData = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      username: true,
      name: true,
      image: true,
      profile: {
        select: { bio: true, avatarUrl: true, level: true, totalXp: true },
      },
      streaks: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { currentDays: true, longestDays: true },
      },
      _count: {
        select: {
          gameEntries: true,
          seriesEntries: true,
          movieEntries: true,
        },
      },
      achievements: {
        where: { featured: true, unlockedAt: { not: null } },
        take: 5,
        select: {
          achievement: { select: { nameEs: true, nameEn: true, rarity: true } },
        },
      },
    },
  });

  if (!userData) redirect(`/${locale}/login`);

  const displayName = userData.username ?? userData.name ?? 'User';
  const level = userData.profile?.level ?? 1;
  const totalXp = userData.profile?.totalXp ?? 0;
  const progress = xpProgress(totalXp);
  const streakDays = userData.streaks[0]?.currentDays ?? 0;
  const longestStreak = userData.streaks[0]?.longestDays ?? 0;
  const avatarSrc = userData.profile?.avatarUrl ?? userData.image ?? undefined;

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Avatar className="h-20 w-20 shrink-0">
          <AvatarImage src={avatarSrc} />
          <AvatarFallback className="bg-primary/20 text-2xl font-bold text-primary">
            {displayName[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h1 className="truncate text-2xl font-bold">{displayName}</h1>
            <Button asChild size="sm" variant="outline">
              <Link href={`/${locale}/profile/edit`}>
                <Pencil className="mr-2 h-3.5 w-3.5" />
                {t('editProfile')}
              </Link>
            </Button>
          </div>

          <LevelProgress
            totalXp={totalXp}
            levelLabel={t('level', { level })}
            xpLabel={t('xpProgress', {
              current: progress.current.toLocaleString(),
              needed: progress.needed.toLocaleString(),
            })}
          />

          <p className="font-mono text-xs text-muted-foreground">
            {totalXp.toLocaleString()} XP total
          </p>
        </div>
      </div>

      {/* Bio */}
      {userData.profile?.bio ? (
        <p className="text-muted-foreground">{userData.profile.bio}</p>
      ) : (
        <p className="italic text-muted-foreground/50">{t('noBio')}</p>
      )}

      <Separator />

      {/* Stats */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t('statsTitle')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard icon={Flame} label={t('streak')} value={`${streakDays}d`} />
          <StatCard icon={Trophy} label="Mejor racha" value={`${longestStreak}d`} />
          <StatCard
            icon={Gamepad2}
            label={t('gamesCompleted')}
            value={userData._count.gameEntries}
          />
          <StatCard icon={Tv} label={t('seriesFinished')} value={userData._count.seriesEntries} />
          <StatCard icon={Film} label={t('moviesWatched')} value={userData._count.movieEntries} />
        </div>
      </div>

      <Separator />

      {/* Featured achievements */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t('achievementsTitle')}
        </h2>
        {userData.achievements.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('achievementsEmpty')}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {userData.achievements.map((ua, i) => (
              <Badge key={i} variant="secondary">
                {locale === 'es' ? ua.achievement.nameEs : ua.achievement.nameEn}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
