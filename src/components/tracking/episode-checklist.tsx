'use client';

import { useState, useCallback } from 'react';
import { ChevronDown, ChevronRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { markEpisodeWatched, unmarkEpisodeWatched } from '@/lib/actions/tracking';

type Episode = {
  episode_number: number;
  season_number: number;
  name: string;
};

type Season = {
  season_number: number;
  name: string;
  episodes: Episode[];
};

type WatchedEp = { seasonNumber: number; episodeNumber: number };

type Props = {
  seriesEntryId: string;
  userId: string;
  seasons: Season[];
  watchedEpisodes: WatchedEp[];
};

export function EpisodeChecklist({ seriesEntryId, userId, seasons, watchedEpisodes }: Props) {
  const [watched, setWatched] = useState<Set<string>>(
    new Set(watchedEpisodes.map((e) => `${e.seasonNumber}-${e.episodeNumber}`)),
  );
  const [expandedSeason, setExpandedSeason] = useState<number | null>(
    seasons[0]?.season_number ?? null,
  );

  const isWatched = useCallback(
    (season: number, ep: number) => watched.has(`${season}-${ep}`),
    [watched],
  );

  async function toggleEpisode(season: number, ep: number) {
    const key = `${season}-${ep}`;
    const wasWatched = watched.has(key);

    // Optimistic update
    setWatched((prev) => {
      const next = new Set(prev);
      if (wasWatched) next.delete(key);
      else next.add(key);
      return next;
    });

    try {
      if (wasWatched) {
        await unmarkEpisodeWatched(seriesEntryId, userId, season, ep);
      } else {
        const result = await markEpisodeWatched(seriesEntryId, userId, season, ep);
        if (result.xp) toast.success(`+${result.xp.xpGained} XP`);
      }
    } catch {
      // Revert
      setWatched((prev) => {
        const next = new Set(prev);
        if (wasWatched) next.add(key);
        else next.delete(key);
        return next;
      });
      toast.error('Error al actualizar episodio');
    }
  }

  // Total progress
  const totalEps = seasons.reduce((sum, s) => sum + s.episodes.length, 0);
  const watchedCount = watched.size;
  const totalPercent = totalEps > 0 ? Math.round((watchedCount / totalEps) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Global progress */}
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>Progreso total</span>
          <span>
            {watchedCount}/{totalEps} episodios ({totalPercent}%)
          </span>
        </div>
        <Progress value={totalPercent} className="h-2" />
      </div>

      {/* Seasons */}
      {seasons.map((season) => {
        const seasonEps = season.episodes.length;
        const seasonWatched = season.episodes.filter((e) =>
          isWatched(season.season_number, e.episode_number),
        ).length;
        const isExpanded = expandedSeason === season.season_number;
        const seasonPercent = seasonEps > 0 ? Math.round((seasonWatched / seasonEps) * 100) : 0;

        return (
          <div key={season.season_number} className="rounded-lg border border-border/50">
            {/* Season header */}
            <button
              onClick={() => setExpandedSeason(isExpanded ? null : season.season_number)}
              className="flex w-full items-center gap-2 p-3 text-left hover:bg-muted/50"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="flex-1 text-sm font-medium">{season.name}</span>
              <span className="text-xs text-muted-foreground">
                {seasonWatched}/{seasonEps}
              </span>
              <div className="w-16">
                <Progress value={seasonPercent} className="h-1.5" />
              </div>
            </button>

            {/* Episodes */}
            {isExpanded && (
              <div className="border-t border-border/50">
                {season.episodes.map((ep) => {
                  const epWatched = isWatched(season.season_number, ep.episode_number);
                  return (
                    <button
                      key={ep.episode_number}
                      onClick={() => toggleEpisode(season.season_number, ep.episode_number)}
                      className={cn(
                        'flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50',
                        epWatched && 'text-muted-foreground',
                      )}
                    >
                      <div
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded border',
                          epWatched
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-muted-foreground/30',
                        )}
                      >
                        {epWatched && <Check className="h-3 w-3" />}
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">
                        E{ep.episode_number.toString().padStart(2, '0')}
                      </span>
                      <span className={cn('flex-1 truncate', epWatched && 'line-through')}>
                        {ep.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
