'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

type Props = {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  totalXp: number;
  action?: React.ReactNode;
};

export function FriendCard({ username, name, image, level, totalXp, action }: Props) {
  const locale = useLocale();
  const displayName = username ?? name ?? '?';

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/50 p-3">
      <Link href={`/${locale}/u/${username}`}>
        <Avatar className="h-10 w-10">
          <AvatarImage src={image ?? undefined} />
          <AvatarFallback className="bg-primary/20 text-sm font-semibold text-primary">
            {displayName[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={`/${locale}/u/${username}`} className="text-sm font-medium hover:underline">
          {displayName}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">
          Nv. {level} · {totalXp.toLocaleString()} XP
        </p>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// Simplified version for search results and pending requests
export function UserCard({
  username,
  name,
  image,
  level,
  action,
}: {
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  action?: React.ReactNode;
}) {
  const displayName = username ?? name ?? '?';

  return (
    <div className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50">
      <Avatar className="h-9 w-9">
        <AvatarImage src={image ?? undefined} />
        <AvatarFallback className="bg-primary/20 text-xs font-semibold text-primary">
          {displayName[0].toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{displayName}</p>
        <p className="text-xs text-muted-foreground">Nv. {level}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
