import { Progress } from '@/components/ui/progress';
import { xpProgress } from '@/lib/xp';

type LevelProgressProps = {
  totalXp: number;
  levelLabel: string;
  xpLabel: string;
};

export function LevelProgress({ totalXp, levelLabel, xpLabel }: LevelProgressProps) {
  const progress = xpProgress(totalXp);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-primary">{levelLabel}</span>
        <span className="font-mono text-xs text-muted-foreground">{xpLabel}</span>
      </div>
      <Progress
        value={progress.percentage}
        className="h-2"
        aria-label={`XP progress: ${progress.percentage}%`}
      />
    </div>
  );
}
