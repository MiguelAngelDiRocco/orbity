import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get('q') ?? '';
  if (q.trim().length < 2) {
    return NextResponse.json([]);
  }

  // Find users whose blocked requests should be excluded
  const blocked = await db.friendRequest.findMany({
    where: {
      OR: [
        { senderId: session.user.id, status: 'REJECTED' },
        { receiverId: session.user.id, status: 'REJECTED' },
      ],
    },
    select: { senderId: true, receiverId: true },
  });

  const blockedIds = new Set<string>();
  for (const b of blocked) {
    blockedIds.add(b.senderId === session.user.id ? b.receiverId : b.senderId);
  }
  blockedIds.add(session.user.id); // Exclude self

  const users = await db.user.findMany({
    where: {
      id: { notIn: [...blockedIds] },
      username: { contains: q, mode: 'insensitive' },
    },
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      profile: { select: { level: true, totalXp: true } },
    },
    take: 15,
  });

  return NextResponse.json(
    users.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      image: u.image,
      level: u.profile?.level ?? 1,
      totalXp: u.profile?.totalXp ?? 0,
    })),
  );
}
