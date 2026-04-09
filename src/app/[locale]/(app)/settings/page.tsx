import { Settings } from 'lucide-react';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { SettingsTabs } from '@/components/settings/settings-tabs';

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [user, profile, steamProfile, riotAccount, riotGameStats] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } }),
    db.profile.findUnique({ where: { userId }, select: { visibility: true } }),
    db.steamProfile.findUnique({
      where: { userId },
      select: {
        steamId: true,
        personaName: true,
        avatarUrl: true,
        syncedAt: true,
        isPublic: true,
      },
    }),
    db.riotAccount.findUnique({
      where: { userId },
      select: { gameName: true, tagLine: true, syncedAt: true },
    }),
    db.riotGameStats.findMany({
      where: { userId },
      select: { game: true, summonerLevel: true, rankedTier: true, rankedRank: true },
    }),
  ]);

  const steamLibraryCount = steamProfile
    ? await db.steamLibraryEntry.count({ where: { userId } })
    : 0;

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Configuración</h1>
      </div>

      <SettingsTabs
        userId={userId}
        visibility={profile?.visibility ?? 'PUBLIC'}
        hasPassword={!!user?.passwordHash}
        steamProfile={
          steamProfile
            ? {
                steamId: steamProfile.steamId,
                personaName: steamProfile.personaName,
                avatarUrl: steamProfile.avatarUrl,
                syncedAt: steamProfile.syncedAt,
                isPublic: steamProfile.isPublic,
                gamesCount: steamLibraryCount,
              }
            : null
        }
        riotAccount={
          riotAccount
            ? {
                gameName: riotAccount.gameName,
                tagLine: riotAccount.tagLine,
                syncedAt: riotAccount.syncedAt,
                games: riotGameStats,
              }
            : null
        }
      />
    </div>
  );
}
