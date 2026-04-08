import { BarChart3 } from 'lucide-react';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { LeaderboardTabs } from '@/components/leaderboard/leaderboard-tabs';

export default async function LeaderboardPage() {
  const session = await auth();
  const userId = session?.user?.id ?? '';

  // Get friend IDs for friends scope
  const friendships = await db.friendship.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    select: { userAId: true, userBId: true },
  });
  const friendIds = friendships.map((f) => (f.userAId === userId ? f.userBId : f.userAId));

  // Fetch both scopes in parallel
  const [globalUsers, friendUsers] = await Promise.all([
    db.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        image: true,
        profile: { select: { totalXp: true, level: true } },
        _count: { select: { achievements: { where: { unlockedAt: { not: null } } } } },
      },
      orderBy: { profile: { totalXp: 'desc' } },
      take: 50,
    }),
    db.user.findMany({
      where: { id: { in: [userId, ...friendIds] } },
      select: {
        id: true,
        username: true,
        name: true,
        image: true,
        profile: { select: { totalXp: true, level: true } },
        _count: { select: { achievements: { where: { unlockedAt: { not: null } } } } },
      },
      orderBy: { profile: { totalXp: 'desc' } },
    }),
  ]);

  const mapUser = (u: (typeof globalUsers)[0], i: number) => ({
    rank: i + 1,
    id: u.id,
    username: u.username,
    name: u.name,
    image: u.image,
    level: u.profile?.level ?? 1,
    totalXp: u.profile?.totalXp ?? 0,
    achievementsCount: u._count.achievements,
    isCurrentUser: u.id === userId,
  });

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <BarChart3 className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Rankings</h1>
      </div>

      <LeaderboardTabs
        globalEntries={globalUsers.map(mapUser)}
        friendEntries={friendUsers.map(mapUser)}
      />
    </div>
  );
}
