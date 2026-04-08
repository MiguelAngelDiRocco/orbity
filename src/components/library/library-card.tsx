import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<string, string> = {
  PLAYING: 'Jugando',
  COMPLETED: 'Completado',
  ABANDONED: 'Abandonado',
  BACKLOG: 'Backlog',
  WATCHING: 'Viendo',
  WATCHED: 'Visto',
  WANT_TO_WATCH: 'Quiero ver',
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PLAYING: 'default',
  WATCHING: 'default',
  COMPLETED: 'secondary',
  WATCHED: 'secondary',
  ABANDONED: 'destructive',
  BACKLOG: 'outline',
  WANT_TO_WATCH: 'outline',
};

type Props = {
  title: string;
  posterUrl?: string | null;
  status: string;
  rating?: number | null;
  sub?: string;
  href?: string;
};

function CardContent({ title, posterUrl, status, rating, sub }: Omit<Props, 'href'>) {
  return (
    <>
      {/* Poster */}
      <div className="relative aspect-[2/3] w-full bg-muted/50">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            className="object-cover transition-opacity group-hover:opacity-80"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 180px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl text-muted-foreground/30">
            ?
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1 p-2.5">
        <p className="line-clamp-2 text-xs font-medium leading-tight">{title}</p>
        {sub && <p className="font-mono text-[10px] text-muted-foreground">{sub}</p>}
        <div className="mt-1 flex items-center justify-between gap-1">
          <Badge variant={STATUS_VARIANT[status] ?? 'outline'} className="px-1.5 py-0 text-[10px]">
            {STATUS_LABELS[status] ?? status}
          </Badge>
          {rating && (
            <span className="font-mono text-xs font-medium text-primary">{rating.toFixed(1)}</span>
          )}
        </div>
      </div>
    </>
  );
}

const cardClass =
  'group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-all hover:border-primary/20 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]';

export function LibraryCard({ href, ...rest }: Props) {
  if (href) {
    return (
      <Link href={href} className={cardClass}>
        <CardContent {...rest} />
      </Link>
    );
  }

  return (
    <div className={cardClass}>
      <CardContent {...rest} />
    </div>
  );
}
