'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type WatchProvider = { id: number; name: string; logoUrl: string };

type Props = {
  id: number;
  title: string;
  year: string | null;
  posterUrl: string | null;
  rating: number | null;
  mediaType: 'movie' | 'tv';
  badge?: string;
  badgeVariant?: 'amber' | 'muted';
  registerHref: string;
  userId: string | null;
};

// ─── Module-level providers cache ────────────────────────────────────────────

const providersCache = new Map<string, WatchProvider[]>();

// ─── Component ───────────────────────────────────────────────────────────────

export function MediaDiscoverCard({
  id,
  title,
  year,
  posterUrl,
  rating,
  mediaType,
  badge,
  badgeVariant = 'amber',
  registerHref,
  userId,
}: Props) {
  const addHref = userId ? null : registerHref;
  const typeLabel = mediaType === 'movie' ? 'Película' : 'Serie';
  const jwLink = `https://www.justwatch.com/ar/buscar?q=${encodeURIComponent(title)}`;

  // null = not yet fetched, [] = no providers, [...] = has providers
  const [providers, setProviders] = useState<WatchProvider[] | null>(null);

  function handleMouseEnter() {
    const key = `${mediaType}-${id}`;
    const cached = providersCache.get(key);
    if (cached !== undefined) {
      setProviders(cached);
      return;
    }
    fetch(`/api/providers?id=${id}&type=${mediaType}`)
      .then((res) => res.json())
      .then((data: WatchProvider[]) => {
        providersCache.set(key, data);
        setProviders(data);
      })
      .catch(() => {
        providersCache.set(key, []);
        setProviders([]);
      });
  }

  return (
    <div className="group relative w-[130px] shrink-0 sm:w-40" onMouseEnter={handleMouseEnter}>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-border bg-muted transition-transform duration-200 group-hover:scale-[1.03] group-hover:shadow-lg group-hover:z-10">
        {/* Poster */}
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 130px, 160px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl text-muted-foreground/30">
            {mediaType === 'movie' ? '🎬' : '📺'}
          </div>
        )}

        {/* Bottom gradient overlay: title / year / rating */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 pt-10">
          <p className="truncate text-xs font-medium leading-snug text-white" title={title}>
            {title}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5">
            {year && <span className="font-mono text-[10px] text-white/60">{year}</span>}
            {rating !== null && rating > 0 && (
              <span className="flex items-center gap-0.5 font-mono text-[10px] text-white/60">
                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                {rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>

        {/* Custom badge (HOY / release date) — top left */}
        {badge && (
          <span
            className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium"
            style={
              badgeVariant === 'muted'
                ? {
                    backgroundColor: 'hsl(var(--muted))',
                    color: 'hsl(var(--muted-foreground))',
                    border: '1px solid hsl(var(--border))',
                  }
                : {
                    backgroundColor: 'var(--color-amber-muted)',
                    color: 'var(--color-amber)',
                    border: '1px solid var(--color-amber-border)',
                  }
            }
          >
            {badge}
          </span>
        )}

        {/* Media type badge — top right */}
        <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-white/80">
          {typeLabel}
        </span>

        {/* Hover overlay: providers + Agregar */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/70 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {/* Skeleton while fetching */}
          {providers === null && (
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-5 w-5 animate-pulse rounded-sm bg-muted/60" />
              ))}
            </div>
          )}

          {/* Provider logos */}
          {providers !== null && providers.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1">
              {providers.slice(0, 4).map((p) => (
                <a
                  key={p.id}
                  href={jwLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={p.name}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Image
                    src={p.logoUrl}
                    alt={p.name}
                    width={20}
                    height={20}
                    className="rounded-sm"
                  />
                </a>
              ))}
              {providers.length > 4 && (
                <span className="self-center font-mono text-[10px] text-foreground/60">
                  +{providers.length - 4} más
                </span>
              )}
            </div>
          )}

          {/* + Agregar */}
          <Link
            href={addHref ?? registerHref}
            className="rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors"
            style={{ backgroundColor: 'var(--color-amber)', color: 'black' }}
          >
            + Agregar
          </Link>
        </div>
      </div>
    </div>
  );
}
