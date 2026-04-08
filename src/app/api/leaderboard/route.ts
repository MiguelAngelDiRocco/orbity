import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const scope = req.nextUrl.searchParams.get('scope') ?? 'global';
  const userId = session.user.id;

  let userFilter: string[] | undefined;

  if (scope === 'friends') {
    const friendships = await db.friendship.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      select: { userAId: true, userBId: true },
    });
    const friendIds = friendships.map((f) => (f.userAId === userId ? f.userBId : f.userAId));
    userFilter = [userId, ...friendIds];
  }

  const users = await db.user.findMany({
    where: userFilter ? { id: { in: userFilter } } : {},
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
  });

  const entries = users.map((u, i) => ({
    rank: i + 1,
    id: u.id,
    username: u.username,
    name: u.name,
    image: u.image,
    level: u.profile?.level ?? 1,
    totalXp: u.profile?.totalXp ?? 0,
    achievementsCount: u._count.achievements,
    isCurrentUser: u.id === userId,
  }));

  return NextResponse.json(entries);
}
