import { xpProgress } from '@/lib/xp';

type LevelProgressProps = {
  totalXp: number;
  levelLabel: string;
  xpLabel: string;
};

export function LevelProgress({ totalXp, levelLabel, xpLabel }: LevelProgressProps) {
  const progress = xpProgress(totalXp);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-display font-semibold text-primary">{levelLabel}</span>
        <span className="font-mono text-xs text-muted-foreground">{xpLabel}</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-sm bg-muted">
        <div
          className="h-full rounded-sm bg-primary transition-all"
          style={{ width: `${progress.percentage}%` }}
          role="progressbar"
          aria-valuenow={progress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`XP progress: ${progress.percentage}%`}
        />
      </div>
    </div>
  );
}
