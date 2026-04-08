import { Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const RARITY_COLORS: Record<string, string> = {
  COMMON: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
  RARE: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  EPIC: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  LEGENDARY: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

const RARITY_LABELS: Record<string, string> = {
  COMMON: 'Común',
  RARE: 'Raro',
  EPIC: 'Épico',
  LEGENDARY: 'Legendario',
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
        'relative flex flex-col gap-2 rounded-lg border p-4 transition-all',
        unlocked
          ? 'border-primary/30 bg-primary/5'
          : 'border-border/50 bg-card opacity-60 grayscale',
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {!unlocked && <Lock className="h-4 w-4 text-muted-foreground" />}
          <h3 className="text-sm font-semibold">{name}</h3>
        </div>
        <Badge variant="outline" className={cn('shrink-0 text-[10px]', RARITY_COLORS[rarity])}>
          {RARITY_LABELS[rarity] ?? rarity}
        </Badge>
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
              <span>
                {progress} / {threshold}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary/40 transition-all"
                style={{ width: `${Math.min((progress / threshold) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}
        {xpBonus > 0 && (
          <span className="shrink-0 font-mono text-[10px] font-semibold text-primary">
            +{xpBonus} XP
          </span>
        )}
      </div>
    </div>
  );
}
