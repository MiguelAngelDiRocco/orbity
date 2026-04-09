import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';

// Map verbose platform names to short display labels
const PLATFORM_LABELS: Record<string, string> = {
  'PC (Microsoft Windows)': 'PC',
  'PlayStation 5': 'PS5',
  'PlayStation 4': 'PS4',
  'Xbox Series X|S': 'Xbox',
  'Xbox One': 'Xbox',
  'Nintendo Switch': 'Switch',
  iOS: 'iOS',
  Android: 'Android',
  macOS: 'Mac',
};

function shortPlatform(name: string): string {
  return PLATFORM_LABELS[name] ?? name.slice(0, 6);
}

type Props = {
  id: number;
  name: string;
  coverUrl: string | null;
  rating: number | null;
  platforms: string[];
  badge?: string;
  registerHref: string;
  userId: string | null;
};

export function GameDiscoverCard({
  name,
  coverUrl,
  rating,
  platforms,
  badge,
  registerHref,
  userId,
}: Props) {
  const addHref = userId ? null : registerHref;
  const displayPlatforms = [...new Set(platforms.map(shortPlatform))].slice(0, 3);

  return (
    <div className="group relative flex w-36 shrink-0 flex-col sm:w-40">
      {/* Cover — 3/4 ratio */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border bg-muted">
        {coverUrl ? (
          <Image src={coverUrl} alt={name} fill className="object-cover" sizes="160px" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl text-muted-foreground/30">
            🎮
          </div>
        )}

        {badge && (
          <span
            className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium"
            style={{
              backgroundColor: 'var(--color-amber-muted)',
              color: 'var(--color-amber)',
              border: '1px solid var(--color-amber-border)',
            }}
          >
            {badge}
          </span>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 flex items-end justify-center bg-background/80 p-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <Link
            href={addHref ?? registerHref}
            className="w-full rounded-md py-1.5 text-center font-mono text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--color-amber)',
              color: 'hsl(var(--primary-foreground))',
            }}
          >
            + Agregar
          </Link>
        </div>
      </div>

      {/* Info */}
      <div className="mt-2 min-w-0">
        <p className="truncate text-xs font-medium leading-snug" title={name}>
          {name}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
          {rating !== null && rating > 0 && (
            <span className="flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground">
              <Star className="h-2.5 w-2.5 fill-current" style={{ color: 'var(--color-amber)' }} />
              {(rating / 10).toFixed(1)}
            </span>
          )}
          {displayPlatforms.map((p) => (
            <span
              key={p}
              className="rounded px-1 py-0 font-mono text-[9px] text-muted-foreground"
              style={{ backgroundColor: 'hsl(var(--muted))' }}
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
