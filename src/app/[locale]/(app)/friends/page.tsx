import { Users } from 'lucide-react';
import { auth } from '@/auth';
import { getFriends, getPendingRequests } from '@/lib/actions/friends';
import { FriendsTabs } from '@/components/friends/friends-tabs';

export default async function FriendsPage() {
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [friends, pending] = await Promise.all([getFriends(userId), getPendingRequests(userId)]);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Users className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Amigos</h1>
      </div>

      <FriendsTabs userId={userId} initialFriends={friends} initialPending={pending} />
    </div>
  );
}
