import { type LucideIcon } from 'lucide-react';

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accent?: boolean;
};

export function StatCard({ icon: Icon, label, value, accent }: StatCardProps) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-lg border p-4 ${accent ? 'border-l-2 border-l-primary border-border' : 'border-border'} bg-card`}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="font-mono text-2xl font-medium tabular-nums">{value}</p>
    </div>
  );
}
