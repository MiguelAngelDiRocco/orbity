import { notFound } from 'next/navigation';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { getTranslations, getLocale } from 'next-intl/server';
import { xpProgress } from '@/lib/xp';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { LevelProgress } from '@/components/profile/level-progress';
import { StatCard } from '@/components/profile/stat-card';
import { Lock, Users, Flame, Gamepad2, Tv, Film } from 'lucide-react';

type PageProps = {
  params: Promise<{ username: string; locale: string }>;
};

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const [t, locale, session] = await Promise.all([getTranslations('profile'), getLocale(), auth()]);

  const userData = await db.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      profile: {
        select: {
          bio: true,
          avatarUrl: true,
          level: true,
          totalXp: true,
          visibility: true,
        },
      },
      streaks: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { currentDays: true },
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

  if (!userData) notFound();

  const isOwnProfile = session?.user?.id === userData.id;
  const visibility = userData.profile?.visibility ?? 'PUBLIC';

  // Visibility gate (Phase 6 will add proper friends check)
  if (!isOwnProfile) {
    if (visibility === 'PRIVATE') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
          <Lock className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">{t('isPrivate')}</p>
        </div>
      );
    }

    if (visibility === 'FRIENDS_ONLY') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
          <Users className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">{t('isFriendsOnly')}</p>
        </div>
      );
    }
  }

  const displayName = userData.username ?? userData.name ?? 'User';
  const level = userData.profile?.level ?? 1;
  const totalXp = userData.profile?.totalXp ?? 0;
  const progress = xpProgress(totalXp);
  const streakDays = userData.streaks[0]?.currentDays ?? 0;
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
          <h1 className="truncate text-2xl font-bold">{displayName}</h1>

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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={Flame} label={t('streak')} value={streakDays} />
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
