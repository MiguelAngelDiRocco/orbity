import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

const RARITY_LABELS: Record<string, string> = {
  COMMON: 'Común',
  RARE: 'Raro',
  EPIC: 'Épico',
  LEGENDARY: 'Legendario',
};

const RARITY_DOT: Record<string, string> = {
  COMMON: 'bg-zinc-400',
  RARE: 'bg-blue-400',
  EPIC: 'bg-purple-400',
  LEGENDARY: 'bg-amber-400',
};

type Props = {
  name: string;
  description: string;
  rarity: string;
  xpBonus: number;
  unlocked: boolean;
  unlockedAt?: Date | null;
  progress?: number;
  threshold: number;
};

export function AchievementCard({
  name,
  description,
  rarity,
  xpBonus,
  unlocked,
  unlockedAt,
  progress = 0,
  threshold,
}: Props) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg border p-4 transition-all',
        unlocked
          ? 'border-[var(--color-amber-border)] bg-[var(--color-amber-muted)]'
          : 'border-border bg-card opacity-40',
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {!unlocked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
          <h3 className="text-sm font-medium">{name}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className={cn('h-1.5 w-1.5 rounded-full', RARITY_DOT[rarity])} />
          <span className="text-[10px] text-muted-foreground">
            {RARITY_LABELS[rarity] ?? rarity}
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-muted-foreground">{description}</p>

      {/* Progress / Status */}
      <div className="mt-auto flex items-center justify-between gap-2">
        {unlocked ? (
          <span className="text-[10px] text-muted-foreground">
            {unlockedAt
              ? new Date(unlockedAt).toLocaleDateString('es-AR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Desbloqueado'}
          </span>
        ) : (
          <div className="flex-1">
            <div className="mb-0.5 flex justify-between text-[10px] text-muted-foreground">
              <span>Progreso</span>
              <span className="font-mono">
                {progress}/{threshold}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-sm bg-muted">
              <div
                className="h-full rounded-sm bg-muted-foreground/30 transition-all"
                style={{ width: `${Math.min((progress / threshold) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}
        {xpBonus > 0 && (
          <span className="shrink-0 font-mono text-[10px] font-medium text-primary">
            +{xpBonus} XP
          </span>
        )}
      </div>
    </div>
  );
}
