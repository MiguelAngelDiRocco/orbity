'use client';

import { Globe, Users } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type LeaderboardEntry = {
  rank: number;
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  totalXp: number;
  achievementsCount: number;
  isCurrentUser: boolean;
};

function LeaderboardRow({ entry }: { entry: LeaderboardEntry }) {
  const displayName = entry.username ?? entry.name ?? '?';

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border px-3 py-2',
        entry.isCurrentUser ? 'border-primary/30 bg-primary/5' : 'border-border/50',
      )}
    >
      {/* Rank */}
      <span
        className={cn(
          'w-7 shrink-0 text-center font-mono text-sm font-bold',
          entry.rank <= 3 ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        {entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : `#${entry.rank}`}
      </span>

      {/* Avatar */}
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={entry.image ?? undefined} />
        <AvatarFallback className="bg-primary/20 text-xs font-semibold text-primary">
          {displayName[0].toUpperCase()}
        </AvatarFallback>
      </Avatar>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {displayName}
          {entry.isCurrentUser && (
            <Badge variant="outline" className="ml-1.5 px-1 py-0 text-[10px]">
              Vos
            </Badge>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          Nv. {entry.level} · {entry.achievementsCount} logros
        </p>
      </div>

      {/* XP */}
      <span className="shrink-0 font-mono text-sm font-semibold text-primary">
        {entry.totalXp.toLocaleString()} XP
      </span>
    </div>
  );
}

type Props = {
  globalEntries: LeaderboardEntry[];
  friendEntries: LeaderboardEntry[];
};

export function LeaderboardTabs({ globalEntries, friendEntries }: Props) {
  return (
    <Tabs defaultValue="global">
      <TabsList className="mb-4 w-full">
        <TabsTrigger value="global" className="flex-1 gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          Global
        </TabsTrigger>
        <TabsTrigger value="friends" className="flex-1 gap-1.5">
          <Users className="h-3.5 w-3.5" />
          Amigos
        </TabsTrigger>
      </TabsList>

      <TabsContent value="global" className="mt-0 space-y-2">
        {globalEntries.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay usuarios aún.</p>
        ) : (
          globalEntries.map((entry) => <LeaderboardRow key={entry.id} entry={entry} />)
        )}
      </TabsContent>

      <TabsContent value="friends" className="mt-0 space-y-2">
        {friendEntries.length <= 1 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Agregá amigos para ver el ranking.
          </p>
        ) : (
          friendEntries.map((entry) => <LeaderboardRow key={entry.id} entry={entry} />)
        )}
      </TabsContent>
    </Tabs>
  );
}
