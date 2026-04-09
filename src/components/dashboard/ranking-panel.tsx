'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export type RankingEntry = {
  userId: string;
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  totalXp: number;
};

type Tab = 'friends' | 'global';

type Props = {
  friendsRanking: RankingEntry[];
  globalRanking: RankingEntry[];
  locale: string;
};

const MEDALS = ['🥇', '🥈', '🥉'];

export function RankingPanel({ friendsRanking, globalRanking, locale }: Props) {
  const [tab, setTab] = useState<Tab>('friends');
  const entries = tab === 'friends' ? friendsRanking : globalRanking;

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-[600]">Ranking</h3>
        <div className="flex gap-1">
          {(['friends', 'global'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded px-2.5 py-1 font-mono text-xs transition-colors',
                tab === t
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t === 'friends' ? 'Amigos' : 'Global'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'friends' && entries.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="text-sm text-muted-foreground">No tenés amigos aún</p>
          <Link
            href={`/${locale}/friends`}
            className="font-mono text-xs text-primary hover:underline"
          >
            Añadir amigos →
          </Link>
        </div>
      ) : entries.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Sin datos globales</p>
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry, idx) => (
            <div key={entry.userId} className="flex items-center gap-2.5">
              <span className="w-5 shrink-0 text-center font-mono text-sm">
                {idx < 3 ? MEDALS[idx] : String(idx + 1)}
              </span>
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-medium uppercase text-muted-foreground">
                {(entry.username ?? entry.name ?? '?').slice(0, 2)}
              </div>
              <p className="min-w-0 flex-1 truncate text-sm font-medium">
                {entry.username ?? entry.name ?? 'Usuario'}
              </p>
              <div className="shrink-0 text-right">
                <p className="font-mono text-xs font-medium text-primary">
                  {entry.totalXp.toLocaleString('es-AR')} XP
                </p>
                <p className="font-mono text-[10px] text-muted-foreground">Nv.{entry.level}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
