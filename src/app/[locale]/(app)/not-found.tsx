import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppNotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <FileQuestion className="h-12 w-12 text-muted-foreground/30" />
      <h2 className="text-xl font-bold">No encontrado</h2>
      <p className="text-sm text-muted-foreground">La página que buscás no existe.</p>
      <Button asChild>
        <Link href="/es/dashboard">Volver al dashboard</Link>
      </Button>
    </div>
  );
}
