import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Gamepad2, Tv, Film, Trophy, ArrowUp, Flame } from 'lucide-react';

const TYPE_ICONS: Record<string, typeof Gamepad2> = {
  GAME_STARTED: Gamepad2,
  GAME_COMPLETED: Gamepad2,
  EPISODE_WATCHED: Tv,
  SEASON_COMPLETED: Tv,
  MOVIE_WATCHED: Film,
  ACHIEVEMENT_UNLOCKED: Trophy,
  LEVEL_UP: ArrowUp,
  STREAK_MILESTONE: Flame,
};

const TYPE_LABELS: Record<string, string> = {
  GAME_STARTED: 'agregó un juego',
  GAME_COMPLETED: 'completó un juego',
  EPISODE_WATCHED: 'vio un episodio',
  SEASON_COMPLETED: 'completó una temporada',
  MOVIE_WATCHED: 'vio una película',
  ACHIEVEMENT_UNLOCKED: 'desbloqueó un logro',
  LEVEL_UP: 'subió de nivel',
  STREAK_MILESTONE: 'logró una racha',
};

function timeAgo(date: Date): string {
  const now = Date.now();
  const diffMs = now - new Date(date).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days}d`;
  return new Date(date).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

type Props = {
  type: string;
  mediaTitle?: string | null;
  mediaImage?: string | null;
  xpGained: number;
  createdAt: Date;
  user: { username: string | null; name: string | null; image: string | null };
  metadata?: unknown;
};

export function ActivityCard({
  type,
  mediaTitle,
  mediaImage,
  xpGained,
  createdAt,
  user,
  metadata,
}: Props) {
  const Icon = TYPE_ICONS[type] ?? Gamepad2;
  const label = TYPE_LABELS[type] ?? type;
  const displayName = user.username ?? user.name ?? '?';
  const meta = metadata as Record<string, unknown> | null;

  let detail = mediaTitle;
  if (type === 'LEVEL_UP' && meta?.newLevel) {
    detail = `Nivel ${meta.newLevel}`;
  }
  if (type === 'ACHIEVEMENT_UNLOCKED' && meta?.achievementName) {
    detail = meta.achievementName as string;
  }

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-card">
      <Avatar className="h-7 w-7 shrink-0">
        <AvatarImage src={user.image ?? undefined} />
        <AvatarFallback className="bg-secondary text-[10px] font-medium">
          {displayName[0].toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-medium">{displayName}</span>{' '}
          <span className="text-muted-foreground">{label}</span>
        </p>
        {detail && (
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium">
            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            {detail}
          </p>
        )}
        <div className="mt-1 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span>{timeAgo(createdAt)}</span>
          {xpGained > 0 && (
            <span className="font-mono font-medium text-primary">+{xpGained} XP</span>
          )}
        </div>
      </div>

      {mediaImage && (
        <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-muted/50">
          <Image
            src={mediaImage}
            alt={mediaTitle ?? ''}
            fill
            className="object-cover"
            sizes="36px"
          />
        </div>
      )}
    </div>
  );
}
