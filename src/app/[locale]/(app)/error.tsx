'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <AlertTriangle className="h-12 w-12 text-destructive/50" />
      <h2 className="text-xl font-bold">Algo salió mal</h2>
      <p className="text-sm text-muted-foreground">
        {error.message || 'Ocurrió un error inesperado.'}
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
