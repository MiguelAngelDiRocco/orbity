'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, UserPlus, UserCheck, Clock, X } from 'lucide-react';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { FriendCard, UserCard } from './friend-card';
import {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
} from '@/lib/actions/friends';

type Friend = {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  level: number;
  totalXp: number;
};

type PendingRequest = {
  id: string;
  senderId: string;
  sender: { id: string; username: string | null; name: string | null; image: string | null };
  receiver: { id: string; username: string | null; name: string | null; image: string | null };
};

type SearchResult = Friend;

type Props = {
  userId: string;
  initialFriends: Friend[];
  initialPending: { incoming: PendingRequest[]; outgoing: PendingRequest[] };
};

export function FriendsTabs({ userId, initialFriends, initialPending }: Props) {
  const router = useRouter();
  const [friends] = useState(initialFriends);
  const [pending, setPending] = useState(initialPending);

  // Search state
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [fetchedQuery, setFetchedQuery] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Set<string>>(
    new Set(initialPending.outgoing.map((r) => r.receiver.id)),
  );

  const debouncedQuery = useDebounce(query, 400);
  const needsFetch = debouncedQuery.trim().length >= 2;
  const searching = needsFetch && fetchedQuery !== debouncedQuery;

  useEffect(() => {
    if (!needsFetch) return;

    const q = debouncedQuery;
    let cancelled = false;
    const encoded = encodeURIComponent(q);

    fetch(`/api/users/search?q=${encoded}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchResult[]) => {
        if (cancelled) return;
        setSearchResults(data);
        setFetchedQuery(q);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, needsFetch]);

  async function handleSend(targetId: string) {
    try {
      await sendFriendRequest(userId, targetId);
      setSentIds((prev) => new Set(prev).add(targetId));
      toast.success('Solicitud enviada');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error al enviar solicitud');
    }
  }

  async function handleAccept(requestId: string) {
    try {
      await acceptFriendRequest(userId, requestId);
      setPending((prev) => ({
        ...prev,
        incoming: prev.incoming.filter((r) => r.id !== requestId),
      }));
      toast.success('Solicitud aceptada');
      router.refresh();
    } catch {
      toast.error('Error al aceptar');
    }
  }

  async function handleReject(requestId: string) {
    try {
      await rejectFriendRequest(userId, requestId);
      setPending((prev) => ({
        ...prev,
        incoming: prev.incoming.filter((r) => r.id !== requestId),
      }));
    } catch {
      toast.error('Error al rechazar');
    }
  }

  async function handleCancel(requestId: string) {
    try {
      await cancelFriendRequest(userId, requestId);
      setPending((prev) => ({
        ...prev,
        outgoing: prev.outgoing.filter((r) => r.id !== requestId),
      }));
    } catch {
      toast.error('Error al cancelar');
    }
  }

  const friendIds = new Set(friends.map((f) => f.id));

  return (
    <Tabs defaultValue="friends">
      <TabsList className="mb-4 w-full">
        <TabsTrigger value="friends" className="flex-1 gap-1.5">
          <UserCheck className="h-3.5 w-3.5" />
          Amigos ({friends.length})
        </TabsTrigger>
        <TabsTrigger value="requests" className="flex-1 gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          Solicitudes ({pending.incoming.length})
        </TabsTrigger>
        <TabsTrigger value="search" className="flex-1 gap-1.5">
          <Search className="h-3.5 w-3.5" />
          Buscar
        </TabsTrigger>
      </TabsList>

      {/* My Friends */}
      <TabsContent value="friends" className="mt-0">
        {friends.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Todavía no tenés amigos. Buscá usuarios para agregar.
          </p>
        ) : (
          <div className="space-y-2">
            {friends.map((f) => (
              <FriendCard key={f.id} {...f} />
            ))}
          </div>
        )}
      </TabsContent>

      {/* Requests */}
      <TabsContent value="requests" className="mt-0 space-y-4">
        {pending.incoming.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recibidas
            </h3>
            <div className="space-y-2">
              {pending.incoming.map((req) => (
                <UserCard
                  key={req.id}
                  username={req.sender.username}
                  name={req.sender.name}
                  image={req.sender.image}
                  level={0}
                  action={
                    <div className="flex gap-1">
                      <Button size="sm" variant="default" onClick={() => handleAccept(req.id)}>
                        Aceptar
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleReject(req.id)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  }
                />
              ))}
            </div>
          </div>
        )}

        {pending.outgoing.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Enviadas
            </h3>
            <div className="space-y-2">
              {pending.outgoing.map((req) => (
                <UserCard
                  key={req.id}
                  username={req.receiver.username}
                  name={req.receiver.name}
                  image={req.receiver.image}
                  level={0}
                  action={
                    <Button size="sm" variant="ghost" onClick={() => handleCancel(req.id)}>
                      Cancelar
                    </Button>
                  }
                />
              ))}
            </div>
          </div>
        )}

        {pending.incoming.length === 0 && pending.outgoing.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tenés solicitudes pendientes.
          </p>
        )}
      </TabsContent>

      {/* Search */}
      <TabsContent value="search" className="mt-0">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre de usuario..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <ScrollArea className="h-80">
          {searching && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-2">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!searching && debouncedQuery.trim().length >= 2 && searchResults.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No se encontraron usuarios.
            </p>
          )}

          {!searching && searchResults.length > 0 && (
            <div className="space-y-1">
              {searchResults.map((user) => {
                const isFriend = friendIds.has(user.id);
                const isPending = sentIds.has(user.id);

                return (
                  <UserCard
                    key={user.id}
                    username={user.username}
                    name={user.name}
                    image={user.image}
                    level={user.level}
                    action={
                      isFriend ? (
                        <Button size="sm" variant="secondary" disabled>
                          Amigos
                        </Button>
                      ) : isPending ? (
                        <Button size="sm" variant="outline" disabled>
                          Pendiente
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => handleSend(user.id)}>
                          <UserPlus className="mr-1 h-3.5 w-3.5" />
                          Agregar
                        </Button>
                      )
                    }
                  />
                );
              })}
            </div>
          )}
        </ScrollArea>
      </TabsContent>
    </Tabs>
  );
}
