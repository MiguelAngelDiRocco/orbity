'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type GameCarouselEntry = {
  id: string;
  appId: string;
  name: string;
  headerImageUrl: string | null;
  playtimeForever: number;
  playtime2Weeks: number | null;
  lastPlayedIso: string | null;
};

type Props = {
  entries: GameCarouselEntry[];
  size?: 'large' | 'medium';
  nowMs: number;
};

function formatLastPlayed(isoDate: string, nowMs: number): string {
  const diffDays = Math.floor((nowMs - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return `hace ${diffDays} días`;
}

export function GameCarousel({ entries, size = 'large', nowMs }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function scroll(dir: 'left' | 'right') {
    if (!scrollRef.current) return;
    const amount = size === 'large' ? 480 : 380;
    scrollRef.current.scrollBy({ left: dir === 'right' ? amount : -amount, behavior: 'smooth' });
  }

  const cardW = size === 'large' ? 220 : 180;
  const imgH = size === 'large' ? 130 : 100;

  return (
    <div className="group relative w-full overflow-hidden">
      {/* Prev */}
      <button
        onClick={() => scroll('left')}
        aria-label="Anterior"
        className="absolute left-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-md opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* Scrollable row */}
      <div
        ref={scrollRef}
        className="w-full flex gap-3 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {entries.map((entry) => {
          const hours = Math.round(entry.playtimeForever / 60);
          const hours2w = entry.playtime2Weeks ? Math.round(entry.playtime2Weeks / 60) : 0;
          const isRecent =
            entry.lastPlayedIso !== null &&
            nowMs - new Date(entry.lastPlayedIso).getTime() < 7 * 24 * 60 * 60 * 1000;

          return (
            <div
              key={entry.id}
              style={{ width: cardW }}
              className="flex shrink-0 cursor-default flex-col rounded-lg border border-border bg-card p-3 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-amber-border)] hover:shadow-[var(--shadow-accent)]"
            >
              {/* Header image */}
              <div
                className="relative overflow-hidden rounded-md bg-muted/50"
                style={{ height: imgH }}
              >
                {entry.headerImageUrl ? (
                  <Image
                    src={entry.headerImageUrl}
                    alt={entry.name}
                    fill
                    className="object-cover"
                    sizes={`${cardW}px`}
                  />
                ) : (
                  <div className="h-full w-full bg-muted" />
                )}
              </div>

              {/* Name — 2 lines max */}
              <p
                className="mt-2 line-clamp-2 text-sm font-medium leading-snug"
                style={{ minHeight: '2.5rem' }}
              >
                {entry.name}
              </p>

              {/* Playtime */}
              <div className="mt-1 flex items-center justify-between gap-1">
                <span className="font-mono text-base font-medium text-primary">
                  {hours.toLocaleString('es-AR')}h
                </span>
                {hours2w > 0 && (
                  <span className="rounded px-1.5 py-0.5 text-xs font-medium bg-[var(--color-success)]/10 text-[var(--color-success)]">
                    {hours2w}h reciente
                  </span>
                )}
              </div>

              {/* Last played — only for medium (recently played) cards */}
              {size === 'medium' && entry.lastPlayedIso && (
                <span
                  className={cn(
                    'mt-1 text-xs',
                    isRecent ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {formatLastPlayed(entry.lastPlayedIso, nowMs)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Next */}
      <button
        onClick={() => scroll('right')}
        aria-label="Siguiente"
        className="absolute right-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-md opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
