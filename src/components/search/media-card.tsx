'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Plus, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MediaSearchResult } from '@/lib/api/types';
import { addGame, addMovie, addSeries } from '@/lib/actions/library';

const GAME_STATUSES = [
  { value: 'BACKLOG', label: 'Backlog' },
  { value: 'PLAYING', label: 'Jugando' },
  { value: 'COMPLETED', label: 'Completado' },
  { value: 'ABANDONED', label: 'Abandonado' },
] as const;

const SERIES_STATUSES = [
  { value: 'BACKLOG', label: 'Backlog' },
  { value: 'WATCHING', label: 'Viendo' },
  { value: 'COMPLETED', label: 'Completado' },
  { value: 'ABANDONED', label: 'Abandonado' },
] as const;

const MOVIE_STATUSES = [
  { value: 'WATCHED', label: 'Visto' },
  { value: 'WANT_TO_WATCH', label: 'Quiero ver' },
] as const;

type Props = { item: MediaSearchResult; userId: string };

export function MediaCard({ item, userId }: Props) {
  const [status, setStatus] = useState<string>(() => {
    if (item.mediaType === 'movie') return 'WATCHED';
    return 'BACKLOG';
  });
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(false);

  const statuses =
    item.mediaType === 'game'
      ? GAME_STATUSES
      : item.mediaType === 'tv'
        ? SERIES_STATUSES
        : MOVIE_STATUSES;

  async function handleAdd() {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic status string from Select
      const statusValue = status as any;
      let result: {
        gamification?: {
          xp?: { xpGained: number; leveledUp: boolean; newLevel: number } | null;
          achievements?: { nameEs: string; xpBonus: number }[];
        } | null;
      };

      if (item.mediaType === 'game') {
        result = await addGame({
          userId,
          igdbId: item.externalId,
          title: item.title,
          coverUrl: item.posterUrl,
          status: statusValue,
        });
      } else if (item.mediaType === 'tv') {
        result = await addSeries({
          userId,
          tmdbId: item.externalId,
          title: item.title,
          posterUrl: item.posterUrl,
          status: statusValue,
        });
      } else {
        result = await addMovie({
          userId,
          tmdbId: item.externalId,
          title: item.title,
          posterUrl: item.posterUrl,
          status: statusValue,
        });
      }

      setAdded(true);
      toast.success(`"${item.title}" agregado a tu biblioteca`);

      // Gamification notifications
      const gam = result.gamification;
      if (gam?.xp) {
        toast.info(`+${gam.xp.xpGained} XP`);
        if (gam.xp.leveledUp) {
          toast.success(`¡Subiste al nivel ${gam.xp.newLevel}!`, { duration: 5000 });
        }
      }
      if (gam?.achievements?.length) {
        for (const ach of gam.achievements) {
          toast.success(`🏆 ${ach.nameEs} (+${ach.xpBonus} XP)`, { duration: 5000 });
        }
      }
    } catch {
      toast.error('No se pudo agregar. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50">
      {/* Poster */}
      <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded bg-muted">
        {item.posterUrl ? (
          <Image src={item.posterUrl} alt={item.title} fill className="object-cover" sizes="44px" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            ?
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.title}</p>
        <p className="text-xs text-muted-foreground">
          {item.year ?? '—'}
          {item.metadata.rating ? ` · ${item.metadata.rating}★` : ''}
        </p>
      </div>

      {/* Status + Add */}
      <div className="flex shrink-0 items-center gap-2">
        <Select value={status} onValueChange={setStatus} disabled={added}>
          <SelectTrigger className="h-8 w-32 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((s) => (
              <SelectItem key={s.value} value={s.value} className="text-xs">
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          size="icon"
          variant={added ? 'secondary' : 'default'}
          className="h-8 w-8 shrink-0"
          onClick={handleAdd}
          disabled={added || loading}
          aria-label={added ? 'Agregado' : 'Agregar a biblioteca'}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : added ? (
            <Check className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
