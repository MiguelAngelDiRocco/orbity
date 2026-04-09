'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Shield, Palette, UserCog, Link2, Loader2, RefreshCw, Unlink } from 'lucide-react';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { LanguageToggle } from '@/components/common/language-toggle';
import { changePassword, deleteAccount } from '@/lib/actions/auth';
import { updateProfile } from '@/lib/actions/profile';
import { connectSteam, disconnectSteam } from '@/lib/actions/steam';
import { connectRiot, disconnectRiot } from '@/lib/actions/riot';

type SteamProfileProps = {
  steamId: string;
  personaName: string;
  avatarUrl: string | null;
  syncedAt: Date | null;
  isPublic: boolean;
  gamesCount: number;
};

type RiotAccountProps = {
  gameName: string;
  tagLine: string;
  syncedAt: Date | null;
  games: Array<{
    game: string;
    summonerLevel: number | null;
    rankedTier: string | null;
    rankedRank: string | null;
  }>;
};

type Props = {
  userId: string;
  visibility: string;
  hasPassword: boolean;
  steamProfile: SteamProfileProps | null;
  riotAccount: RiotAccountProps | null;
};

export function SettingsTabs({
  userId,
  visibility: initialVisibility,
  hasPassword,
  steamProfile: initialSteamProfile,
  riotAccount: initialRiotAccount,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Account
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // Privacy
  const [visibility, setVisibility] = useState(initialVisibility);

  // Steam
  const [steamInput, setSteamInput] = useState('');
  const [steamProfile, setSteamProfile] = useState<SteamProfileProps | null>(initialSteamProfile);
  const [isSteamPending, startSteamTransition] = useTransition();

  // Riot
  const [riotInput, setRiotInput] = useState('');
  const [riotAccount, setRiotAccount] = useState<RiotAccountProps | null>(initialRiotAccount);
  const [isRiotPending, startRiotTransition] = useTransition();

  function handleChangePassword() {
    if (newPw !== confirmPw) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    startTransition(async () => {
      const result = await changePassword(userId, currentPw, newPw);
      if (result.success) {
        toast.success('Contraseña actualizada');
        setCurrentPw('');
        setNewPw('');
        setConfirmPw('');
      } else {
        const msgs: Record<string, string> = {
          WRONG_PASSWORD: 'Contraseña actual incorrecta',
          PASSWORD_TOO_SHORT: 'La nueva contraseña es muy corta (mín. 8)',
          NO_PASSWORD: 'Tu cuenta usa Google. No podés cambiar la contraseña.',
        };
        toast.error(msgs[result.error] ?? 'Error al cambiar contraseña');
      }
    });
  }

  function handleDeleteAccount() {
    if (deleteConfirm !== 'ELIMINAR') return;
    startTransition(async () => {
      await deleteAccount(userId);
    });
  }

  function handleVisibilityChange(value: string) {
    setVisibility(value);
    startTransition(async () => {
      const result = await updateProfile({ visibility: value });
      if (result.success) {
        toast.success('Privacidad actualizada');
        router.refresh();
      } else {
        toast.error('Error al actualizar privacidad');
      }
    });
  }

  function handleConnectSteam() {
    if (!steamInput.trim()) return;
    startSteamTransition(async () => {
      const result = await connectSteam(userId, steamInput.trim());
      if (result.success) {
        toast.success(`Steam conectado: ${result.personaName}`);
        setSteamInput('');
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleSyncSteam() {
    startSteamTransition(async () => {
      const res = await fetch('/api/steam/sync');
      if (res.ok) {
        const data = (await res.json()) as { synced: number };
        toast.success(`Biblioteca sincronizada: ${data.synced} juegos`);
        setSteamProfile((prev) => (prev ? { ...prev, syncedAt: new Date() } : prev));
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? 'Error al sincronizar');
      }
    });
  }

  function handleDisconnectSteam() {
    startSteamTransition(async () => {
      const result = await disconnectSteam(userId);
      if (result.success) {
        toast.success('Steam desconectado');
        setSteamProfile(null);
        router.refresh();
      } else {
        toast.error('Error al desconectar Steam');
      }
    });
  }

  function handleConnectRiot() {
    const trimmed = riotInput.trim();
    const hashIdx = trimmed.lastIndexOf('#');
    if (hashIdx < 1 || hashIdx === trimmed.length - 1) {
      toast.error('Formato inválido. Usá NombreJugador#TAG (ej: mozarto#5525)');
      return;
    }
    const gameName = trimmed.slice(0, hashIdx);
    const tagLine = trimmed.slice(hashIdx + 1);
    startRiotTransition(async () => {
      const result = await connectRiot(userId, gameName, tagLine);
      if (result.success) {
        const gameLabels = result.gamesFound.join(', ').toUpperCase() || 'ninguno';
        toast.success(`Riot conectado: ${result.gameName}#${result.tagLine} (${gameLabels})`);
        setRiotInput('');
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleSyncRiot() {
    startRiotTransition(async () => {
      const res = await fetch('/api/riot/sync');
      if (res.ok) {
        toast.success('Riot sincronizado');
        setRiotAccount((prev) => (prev ? { ...prev, syncedAt: new Date() } : prev));
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? 'Error al sincronizar');
      }
    });
  }

  function handleDisconnectRiot() {
    startRiotTransition(async () => {
      const result = await disconnectRiot(userId);
      if (result.success) {
        toast.success('Riot desconectado');
        setRiotAccount(null);
        router.refresh();
      } else {
        toast.error('Error al desconectar Riot');
      }
    });
  }

  return (
    <Tabs defaultValue="account">
      <TabsList className="mb-4 w-full">
        <TabsTrigger value="account" className="flex-1 gap-1.5">
          <UserCog className="h-3.5 w-3.5" />
          Cuenta
        </TabsTrigger>
        <TabsTrigger value="privacy" className="flex-1 gap-1.5">
          <Shield className="h-3.5 w-3.5" />
          Privacidad
        </TabsTrigger>
        <TabsTrigger value="connections" className="flex-1 gap-1.5">
          <Link2 className="h-3.5 w-3.5" />
          Conexiones
        </TabsTrigger>
        <TabsTrigger value="appearance" className="flex-1 gap-1.5">
          <Palette className="h-3.5 w-3.5" />
          Apariencia
        </TabsTrigger>
      </TabsList>

      {/* Account */}
      <TabsContent value="account" className="mt-0 space-y-6">
        {hasPassword && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Cambiar contraseña</h3>
            <div className="space-y-2">
              <Label>Contraseña actual</Label>
              <Input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Nueva contraseña</Label>
              <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Confirmar nueva contraseña</Label>
              <Input
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              onClick={handleChangePassword}
              disabled={isPending || !currentPw || !newPw}
            >
              {isPending ? 'Guardando...' : 'Cambiar contraseña'}
            </Button>
          </div>
        )}

        <Separator />

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-destructive">Zona de peligro</h3>
          <p className="text-xs text-muted-foreground">
            Escribí ELIMINAR para confirmar. Tu cuenta se desactivará y tus datos se conservarán por
            30 días antes de ser eliminados permanentemente.
          </p>
          <Input
            placeholder='Escribí "ELIMINAR"'
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
          />
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteAccount}
            disabled={deleteConfirm !== 'ELIMINAR' || isPending}
          >
            Eliminar cuenta
          </Button>
        </div>
      </TabsContent>

      {/* Privacy */}
      <TabsContent value="privacy" className="mt-0 space-y-4">
        <div className="space-y-2">
          <Label>Visibilidad del perfil</Label>
          <Select value={visibility} onValueChange={handleVisibilityChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PUBLIC">Público</SelectItem>
              <SelectItem value="FRIENDS_ONLY">Solo amigos</SelectItem>
              <SelectItem value="PRIVATE">Privado</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Controlá quién puede ver tu perfil y estadísticas.
          </p>
        </div>
      </TabsContent>

      {/* Connections */}
      <TabsContent value="connections" className="mt-0 space-y-6">
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Steam</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Conectá tu cuenta de Steam para ver tu biblioteca y estadísticas de juego.
            </p>
          </div>

          {steamProfile ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                {steamProfile.avatarUrl && (
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                    <Image
                      src={steamProfile.avatarUrl}
                      alt={steamProfile.personaName}
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{steamProfile.personaName}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {steamProfile.gamesCount} juegos
                    {steamProfile.syncedAt && (
                      <>
                        {' '}
                        · Sync:{' '}
                        {new Date(steamProfile.syncedAt).toLocaleDateString('es-AR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSyncSteam}
                  disabled={isSteamPending}
                >
                  {isSteamPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Sincronizar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDisconnectSteam}
                  disabled={isSteamPending}
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Desconectar
                </Button>
              </div>

              {!steamProfile.isPublic && (
                <p className="mt-2 text-xs text-destructive">
                  Tu perfil de Steam está privado. La sincronización no funcionará hasta que lo
                  hagas público.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="steam-input">Steam ID o URL de perfil</Label>
                <div className="flex gap-2">
                  <Input
                    id="steam-input"
                    placeholder="76561198... o tu nombre de vanidad"
                    value={steamInput}
                    onChange={(e) => setSteamInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConnectSteam();
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={handleConnectSteam}
                    disabled={isSteamPending || !steamInput.trim()}
                  >
                    {isSteamPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Conectar'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tu perfil de Steam debe ser público. Podés usar tu Steam ID64, nombre de vanidad o
                  URL completa (steamcommunity.com/id/...).
                </p>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Riot Games */}
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Riot Games</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Conectá tu cuenta de Riot para ver stats de LoL, TFT y Valorant.
            </p>
          </div>

          {riotAccount ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {riotAccount.gameName}
                  <span className="text-muted-foreground">#{riotAccount.tagLine}</span>
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {riotAccount.games.map((g) => (
                    <span
                      key={g.game}
                      className="rounded-full border border-border bg-muted px-2 py-0.5 font-mono text-[10px] uppercase"
                    >
                      {g.game === 'lol' && g.summonerLevel != null
                        ? `LoL Nv.${g.summonerLevel}${g.rankedTier ? ` · ${g.rankedTier} ${g.rankedRank ?? ''}` : ''}`
                        : g.game === 'tft'
                          ? `TFT${g.rankedTier ? ` · ${g.rankedTier}` : ''}`
                          : 'Valorant'}
                    </span>
                  ))}
                </div>
                {riotAccount.syncedAt && (
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    Sync:{' '}
                    {new Date(riotAccount.syncedAt).toLocaleDateString('es-AR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSyncRiot}
                  disabled={isRiotPending}
                >
                  {isRiotPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Sincronizar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDisconnectRiot}
                  disabled={isRiotPending}
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Desconectar
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="riot-input">Riot ID</Label>
              <div className="flex gap-2">
                <Input
                  id="riot-input"
                  placeholder="NombreJugador#TAG"
                  value={riotInput}
                  onChange={(e) => setRiotInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConnectRiot();
                  }}
                />
                <Button
                  size="sm"
                  onClick={handleConnectRiot}
                  disabled={isRiotPending || !riotInput.trim()}
                >
                  {isRiotPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Conectar'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Ingresá tu Riot ID (ej: mozarto#5525)</p>
            </div>
          )}
        </div>
      </TabsContent>

      {/* Appearance */}
      <TabsContent value="appearance" className="mt-0 space-y-6">
        <div className="space-y-2">
          <Label>Tema</Label>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="text-sm text-muted-foreground">Alternar entre claro y oscuro</span>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label>Idioma</Label>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <span className="text-sm text-muted-foreground">Cambiar entre español e inglés</span>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
