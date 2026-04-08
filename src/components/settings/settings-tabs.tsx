'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Shield, Palette, UserCog } from 'lucide-react';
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

type Props = {
  userId: string;
  visibility: string;
  hasPassword: boolean;
};

export function SettingsTabs({ userId, visibility: initialVisibility, hasPassword }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Account
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // Privacy
  const [visibility, setVisibility] = useState(initialVisibility);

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
