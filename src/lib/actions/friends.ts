'use server';

import { db } from '@/lib/db';

// ─── Types ───────────────────────────────────────────────────────────────────

type FriendProfile = {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  totalXp: number;
};

type PendingRequest = {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  createdAt: Date;
  sender: { id: string; username: string | null; name: string | null; image: string | null };
  receiver: { id: string; username: string | null; name: string | null; image: string | null };
};

export type FriendshipStatus = 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIENDS' | 'BLOCKED';

// ─── Send request ────────────────────────────────────────────────────────────

export async function sendFriendRequest(userId: string, targetUserId: string) {
  if (userId === targetUserId) throw new Error('Cannot send request to yourself');

  // Check if a request already exists in either direction
  const existing = await db.friendRequest.findFirst({
    where: {
      OR: [
        { senderId: userId, receiverId: targetUserId },
        { senderId: targetUserId, receiverId: userId },
      ],
    },
  });

  if (existing) {
    if (existing.status === 'ACCEPTED') throw new Error('Already friends');
    if (existing.status === 'PENDING') throw new Error('Request already pending');
  }

  // Check if already friends
  const friendship = await db.friendship.findFirst({
    where: {
      OR: [
        { userAId: userId, userBId: targetUserId },
        { userAId: targetUserId, userBId: userId },
      ],
    },
  });
  if (friendship) throw new Error('Already friends');

  return db.friendRequest.create({
    data: { senderId: userId, receiverId: targetUserId, status: 'PENDING' },
  });
}

// ─── Accept / Reject ─────────────────────────────────────────────────────────

export async function acceptFriendRequest(userId: string, requestId: string) {
  const request = await db.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.receiverId !== userId || request.status !== 'PENDING') {
    throw new Error('Invalid request');
  }

  await db.$transaction([
    db.friendRequest.update({
      where: { id: requestId },
      data: { status: 'ACCEPTED' },
    }),
    db.friendship.create({
      data: {
        userAId: request.senderId < request.receiverId ? request.senderId : request.receiverId,
        userBId: request.senderId < request.receiverId ? request.receiverId : request.senderId,
      },
    }),
  ]);
}

export async function rejectFriendRequest(userId: string, requestId: string) {
  const request = await db.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.receiverId !== userId || request.status !== 'PENDING') {
    throw new Error('Invalid request');
  }
  await db.friendRequest.delete({ where: { id: requestId } });
}

export async function cancelFriendRequest(userId: string, requestId: string) {
  const request = await db.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.senderId !== userId || request.status !== 'PENDING') {
    throw new Error('Invalid request');
  }
  await db.friendRequest.delete({ where: { id: requestId } });
}

// ─── Remove friend ──────────────────────────────────────────────────────────

export async function removeFriend(userId: string, friendshipId: string) {
  const friendship = await db.friendship.findUnique({ where: { id: friendshipId } });
  if (!friendship || (friendship.userAId !== userId && friendship.userBId !== userId)) {
    throw new Error('Not a friend');
  }

  // Delete friendship and the accepted request
  const otherId = friendship.userAId === userId ? friendship.userBId : friendship.userAId;
  await db.$transaction([
    db.friendship.delete({ where: { id: friendshipId } }),
    db.friendRequest.deleteMany({
      where: {
        OR: [
          { senderId: userId, receiverId: otherId },
          { senderId: otherId, receiverId: userId },
        ],
      },
    }),
  ]);
}

// ─── Block ───────────────────────────────────────────────────────────────────

export async function blockUser(userId: string, targetUserId: string) {
  // Remove any existing friendship
  await db.friendship.deleteMany({
    where: {
      OR: [
        { userAId: userId, userBId: targetUserId },
        { userAId: targetUserId, userBId: userId },
      ],
    },
  });

  // Upsert friend request to REJECTED (acts as block)
  await db.friendRequest.upsert({
    where: { senderId_receiverId: { senderId: userId, receiverId: targetUserId } },
    create: { senderId: userId, receiverId: targetUserId, status: 'REJECTED' },
    update: { status: 'REJECTED' },
  });
}

// ─── Read ────────────────────────────────────────────────────────────────────

export async function getFriends(userId: string): Promise<FriendProfile[]> {
  const friendships = await db.friendship.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    include: {
      userA: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
          profile: { select: { level: true, totalXp: true } },
        },
      },
      userB: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
          profile: { select: { level: true, totalXp: true } },
        },
      },
    },
  });

  return friendships.map((f) => {
    const friend = f.userAId === userId ? f.userB : f.userA;
    return {
      id: friend.id,
      username: friend.username,
      name: friend.name,
      image: friend.image,
      level: friend.profile?.level ?? 1,
      totalXp: friend.profile?.totalXp ?? 0,
    };
  });
}

export async function getPendingRequests(
  userId: string,
): Promise<{ incoming: PendingRequest[]; outgoing: PendingRequest[] }> {
  const [incoming, outgoing] = await Promise.all([
    db.friendRequest.findMany({
      where: { receiverId: userId, status: 'PENDING' },
      include: {
        sender: { select: { id: true, username: true, name: true, image: true } },
        receiver: { select: { id: true, username: true, name: true, image: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.friendRequest.findMany({
      where: { senderId: userId, status: 'PENDING' },
      include: {
        sender: { select: { id: true, username: true, name: true, image: true } },
        receiver: { select: { id: true, username: true, name: true, image: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { incoming, outgoing };
}

export async function getFriendshipStatus(
  userId: string,
  targetUserId: string,
): Promise<FriendshipStatus> {
  // Check friendship first
  const friendship = await db.friendship.findFirst({
    where: {
      OR: [
        { userAId: userId, userBId: targetUserId },
        { userAId: targetUserId, userBId: userId },
      ],
    },
  });
  if (friendship) return 'FRIENDS';

  // Check pending requests
  const request = await db.friendRequest.findFirst({
    where: {
      OR: [
        { senderId: userId, receiverId: targetUserId },
        { senderId: targetUserId, receiverId: userId },
      ],
      status: 'PENDING',
    },
  });

  if (request) {
    return request.senderId === userId ? 'PENDING_SENT' : 'PENDING_RECEIVED';
  }

  // Check blocked
  const blocked = await db.friendRequest.findFirst({
    where: { senderId: userId, receiverId: targetUserId, status: 'REJECTED' },
  });
  if (blocked) return 'BLOCKED';

  return 'NONE';
}

export async function getPendingRequestCount(userId: string): Promise<number> {
  return db.friendRequest.count({
    where: { receiverId: userId, status: 'PENDING' },
  });
}
