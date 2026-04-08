'use client';

import { Suspense, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { KeyRound, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resetPassword } from '@/lib/actions/auth';

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<'success' | 'error' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setErrorMsg('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden');
      return;
    }

    startTransition(async () => {
      const res = await resetPassword(token, password);
      if (res.success) {
        setResult('success');
      } else {
        setResult('error');
        setErrorMsg(
          res.error === 'INVALID_OR_EXPIRED_TOKEN'
            ? 'El link expiró o ya fue usado. Solicitá uno nuevo.'
            : 'Ocurrió un error. Intentá de nuevo.',
        );
      }
    });
  }

  if (!token) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive" />
        <p>Link inválido.</p>
        <Button asChild>
          <Link href={`/${locale}/forgot-password`}>Solicitar nuevo link</Link>
        </Button>
      </div>
    );
  }

  if (result === 'success') {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <CheckCircle className="h-10 w-10 text-green-500" />
        <h2 className="text-xl font-bold">Contraseña actualizada</h2>
        <p className="text-muted-foreground">Ya podés iniciar sesión con tu nueva contraseña.</p>
        <Button asChild>
          <Link href={`/${locale}/login`}>{t('login')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <KeyRound className="h-8 w-8 text-primary" />
        <h1 className="text-xl font-bold">{t('resetPassword')}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">{t('password')}</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            required
            minLength={8}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{t('confirmPassword')}</Label>
          <Input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        {(errorMsg || result === 'error') && <p className="text-sm text-destructive">{errorMsg}</p>}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Guardando...' : t('resetPassword')}
        </Button>
      </form>
    </div>
  );
}
