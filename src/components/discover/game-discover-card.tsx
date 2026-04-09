import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';

// ─── Platform icons ───────────────────────────────────────────────────────────

const PC_IDS = [6];
const PS_IDS = [48, 167];
const XBOX_IDS = [49, 169];
const NINTENDO_IDS = [130];

function getPlatformIcons(platformIds: number[]): string[] {
  const icons: string[] = [];
  if (platformIds.some((id) => PC_IDS.includes(id))) icons.push('🖥');
  if (platformIds.some((id) => PS_IDS.includes(id))) icons.push('🎮');
  if (platformIds.some((id) => XBOX_IDS.includes(id))) icons.push('🟢');
  if (platformIds.some((id) => NINTENDO_IDS.includes(id))) icons.push('🔴');
  return icons;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  id: number;
  name: string;
  coverUrl: string | null;
  rating: number | null; // IGDB 0-100 scale
  platformIds: number[];
  badge?: string;
  badgeVariant?: 'green' | 'orange' | 'amber';
  countdown?: string; // e.g. "7 días", "1m 17d"
  registerHref: string;
  userId: string | null;
};

// ─── Component ───────────────────────────────────────────────────────────────

export function GameDiscoverCard({
  name,
  coverUrl,
  rating,
  platformIds,
  badge,
  badgeVariant = 'amber',
  countdown,
  registerHref,
  userId,
}: Props) {
  const addHref = userId ? null : registerHref;
  const displayRating = rating !== null && rating > 0 ? (rating / 10).toFixed(1) : null;
  const platformIcons = getPlatformIcons(platformIds);

  const badgeStyle =
    badgeVariant === 'green'
      ? {
          backgroundColor: 'rgba(34,197,94,0.2)',
          color: 'rgb(74,222,128)',
          border: '1px solid rgba(34,197,94,0.4)',
        }
      : badgeVariant === 'orange'
        ? {
            backgroundColor: 'rgba(249,115,22,0.2)',
            color: 'rgb(251,146,60)',
            border: '1px solid rgba(249,115,22,0.4)',
          }
        : {
            backgroundColor: 'var(--color-amber-muted)',
            color: 'var(--color-amber)',
            border: '1px solid var(--color-amber-border)',
          };

  return (
    <div className="group relative w-40 shrink-0 sm:w-[180px]">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-border bg-muted transition-transform duration-200 group-hover:scale-[1.03] group-hover:shadow-lg group-hover:z-10">
        {/* Cover image */}
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 160px, 180px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl text-muted-foreground/30">
            🎮
          </div>
        )}

        {/* Bottom gradient overlay: title / countdown / rating + platforms */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-2.5 pt-14">
          <p className="truncate text-xs font-medium leading-snug text-white" title={name}>
            {name}
          </p>

          {countdown && (
            <span
              className="mt-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[9px] text-white/80"
              style={{
                backgroundColor: 'rgba(0,0,0,0.5)',
                border: '1px solid rgba(255,255,255,0.15)',
              }}
            >
              {countdown}
            </span>
          )}

          <div className="mt-1 flex items-center justify-between gap-1">
            {displayRating && (
              <span className="flex items-center gap-0.5 font-mono text-[10px] text-white/70">
                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                {displayRating}
              </span>
            )}
            {platformIcons.length > 0 && (
              <div className="ml-auto flex gap-0.5">
                {platformIcons.map((icon, i) => (
                  <span key={i} className="text-[11px] leading-none">
                    {icon}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Badge — top left */}
        {badge && (
          <span
            className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium"
            style={badgeStyle}
          >
            {badge}
          </span>
        )}

        {/* Hover overlay with + Agregar */}
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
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
