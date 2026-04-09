'use client';

import { useState } from 'react';
import { Gamepad2, Tv, Film, Trophy, Zap, Flame } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SerializedFeedItem = {
  id: string;
  userId: string;
  type: string;
  mediaType: string | null;
  mediaTitle: string | null;
  mediaImage: string | null;
  xpGained: number;
  createdAtIso: string;
  user: { username: string | null; name: string | null; image: string | null };
};

type Tab = 'own' | 'friends';

type Props = {
  ownFeed: SerializedFeedItem[];
  friendsFeed: SerializedFeedItem[];
};

const TYPE_META: Record<string, { icon: LucideIcon; label: string }> = {
  GAME_STARTED: { icon: Gamepad2, label: 'Empezó a jugar' },
  GAME_COMPLETED: { icon: Gamepad2, label: 'Completó' },
  EPISODE_WATCHED: { icon: Tv, label: 'Vio episodio de' },
  SEASON_COMPLETED: { icon: Tv, label: 'Completó temporada de' },
  MOVIE_WATCHED: { icon: Film, label: 'Vio' },
  ACHIEVEMENT_UNLOCKED: { icon: Trophy, label: 'Desbloqueó' },
  LEVEL_UP: { icon: Zap, label: 'Subió al nivel' },
  STREAK_MILESTONE: { icon: Flame, label: 'Racha de' },
};

function relativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  return `hace ${days}d`;
}

function displayName(user: SerializedFeedItem['user']): string {
  return user.username ?? user.name?.split(' ')[0] ?? 'Usuario';
}

function ActivityRow({ item, showUser }: { item: SerializedFeedItem; showUser: boolean }) {
  const meta = TYPE_META[item.type] ?? { icon: Zap, label: item.type };
  const Icon = meta.icon;

  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">
          {showUser && <span className="font-medium">{displayName(item.user)} </span>}
          <span className="text-muted-foreground">{meta.label}</span>
          {item.mediaTitle && <span className="font-medium"> {item.mediaTitle}</span>}
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="font-mono text-[10px] text-muted-foreground">
            {relativeTime(item.createdAtIso)}
          </span>
          {item.xpGained > 0 && (
            <span className="font-mono text-[10px] text-primary">+{item.xpGained} XP</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ActivityFeedPanel({ ownFeed, friendsFeed }: Props) {
  const [tab, setTab] = useState<Tab>('own');
  const items = tab === 'own' ? ownFeed : friendsFeed;

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-1">
          {(
            [
              { key: 'own' as Tab, label: 'Mi XP' },
              { key: 'friends' as Tab, label: 'Amigos' },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'rounded px-2.5 py-1 font-mono text-xs transition-colors',
                tab === key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] text-muted-foreground/60">Ver todo →</span>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No hay actividad aún</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <ActivityRow key={item.id} item={item} showUser={tab === 'friends'} />
          ))}
        </div>
      )}
    </div>
  );
}
