'use client';

import { useState, useEffect } from 'react';
import { Search, Gamepad2, Tv, Film } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDebounce } from '@/hooks/use-debounce';
import { MediaCard } from './media-card';
import type { MediaSearchResult } from '@/lib/api/types';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
};

type Tab = 'movies' | 'tv' | 'games';

function ResultList({
  results,
  loading,
  query,
  userId,
}: {
  results: MediaSearchResult[];
  loading: boolean;
  query: string;
  userId: string;
}) {
  if (query.trim().length < 2) {
    return (
      <p className="p-4 text-center text-sm text-muted-foreground">
        Escribí al menos 2 caracteres para buscar
      </p>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2 p-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <Skeleton className="h-16 w-11 rounded" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <p className="p-4 text-center text-sm text-muted-foreground">
        Sin resultados para &ldquo;{query}&rdquo;
      </p>
    );
  }

  return (
    <div className="space-y-1 p-1">
      {results.map((item) => (
        <MediaCard key={`${item.mediaType}-${item.externalId}`} item={item} userId={userId} />
      ))}
    </div>
  );
}

const EMPTY_RESULTS: Record<Tab, MediaSearchResult[]> = { movies: [], tv: [], games: [] };

export function SearchModal({ open, onOpenChange, userId }: Props) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('games');
  const [results, setResults] = useState<Record<Tab, MediaSearchResult[]>>(EMPTY_RESULTS);
  // Track what query+tab the current results are for to derive loading state
  const [fetchedFor, setFetchedFor] = useState<{ query: string; tab: Tab } | null>(null);

  const debouncedQuery = useDebounce(query, 400);

  const needsFetch = debouncedQuery.trim().length >= 2;
  const isLoading =
    needsFetch && (fetchedFor?.query !== debouncedQuery || fetchedFor?.tab !== activeTab);

  // Reset state when dialog closes
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery('');
      setResults(EMPTY_RESULTS);
      setFetchedFor(null);
    }
    onOpenChange(nextOpen);
  }

  useEffect(() => {
    if (!needsFetch) return;

    const tab = activeTab;
    const q = debouncedQuery;
    const encoded = encodeURIComponent(q);

    let cancelled = false;

    fetch(`/api/search/${tab}?q=${encoded}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: MediaSearchResult[]) => {
        if (cancelled) return;
        setResults((prev) => ({ ...prev, [tab]: data }));
        setFetchedFor({ query: q, tab });
      })
      .catch(() => {
        if (cancelled) return;
        setResults((prev) => ({ ...prev, [tab]: [] }));
        setFetchedFor({ query: q, tab });
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, activeTab, needsFetch]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg p-0">
        <DialogHeader className="border-b px-4 pb-3 pt-4">
          <DialogTitle className="sr-only">Buscar</DialogTitle>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Buscar juegos, series, películas..."
              className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as Tab)}
          className="px-4 pb-4 pt-2"
        >
          <TabsList className="mb-3 w-full">
            <TabsTrigger value="games" className="flex-1 gap-1.5">
              <Gamepad2 className="h-3.5 w-3.5" />
              Juegos
            </TabsTrigger>
            <TabsTrigger value="tv" className="flex-1 gap-1.5">
              <Tv className="h-3.5 w-3.5" />
              Series
            </TabsTrigger>
            <TabsTrigger value="movies" className="flex-1 gap-1.5">
              <Film className="h-3.5 w-3.5" />
              Películas
            </TabsTrigger>
          </TabsList>

          {(['games', 'tv', 'movies'] as Tab[]).map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-0">
              <ScrollArea className="h-80">
                <ResultList
                  results={results[tab]}
                  loading={isLoading && activeTab === tab}
                  query={debouncedQuery}
                  userId={userId}
                />
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
