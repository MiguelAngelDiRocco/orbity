'use client';

import { useState } from 'react';
import { Zap, Plus, Tv, Film, Gamepad2, Clock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatsPeriodData = {
  xpGained: number;
  entriesAdded: number;
  episodesWatched: number;
  moviesWatched: number;
  gamesCompleted: number;
  hoursPlayed: number;
};

type Tab = 'today' | 'week' | 'month';

type Props = {
  today: StatsPeriodData;
  week: StatsPeriodData;
  month: StatsPeriodData;
};

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'today', label: 'Hoy' },
  { key: 'week', label: 'Semana' },
  { key: 'month', label: 'Mes' },
];

type StatRow = {
  icon: LucideIcon;
  label: string;
  getValue: (d: StatsPeriodData) => string;
  accent?: boolean;
};

const STAT_ROWS: StatRow[] = [
  {
    icon: Zap,
    label: 'XP ganados',
    getValue: (d) => d.xpGained.toLocaleString('es-AR'),
    accent: true,
  },
  { icon: Plus, label: 'Añadidos', getValue: (d) => String(d.entriesAdded) },
  { icon: Tv, label: 'Episodios', getValue: (d) => String(d.episodesWatched) },
  { icon: Film, label: 'Películas', getValue: (d) => String(d.moviesWatched) },
  { icon: Gamepad2, label: 'Completados', getValue: (d) => String(d.gamesCompleted) },
  { icon: Clock, label: 'Horas jug.', getValue: (d) => `${d.hoursPlayed}h` },
];

export function StatsPanel({ today, week, month }: Props) {
  const [tab, setTab] = useState<Tab>('week');
  const data = tab === 'today' ? today : tab === 'week' ? week : month;

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-[600]">Estadísticas</h3>
        <div className="flex gap-1">
          {TABS.map(({ key, label }) => (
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
      </div>

      <div className="grid grid-cols-2 gap-3">
        {STAT_ROWS.map(({ icon: Icon, label, getValue, accent }) => (
          <div key={label} className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <Icon
                className={cn('h-3.5 w-3.5', accent ? 'text-primary' : 'text-muted-foreground')}
              />
            </div>
            <div>
              <p
                className={cn(
                  'font-mono text-sm font-medium leading-none',
                  accent && 'text-primary',
                )}
              >
                {getValue(data)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
