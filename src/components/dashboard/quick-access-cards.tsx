import Link from 'next/link';
import { Gamepad2, Tv, Film, ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type QuickCard = {
  href: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
};

type Props = { locale: string };

export function QuickAccessCards({ locale }: Props) {
  const cards: QuickCard[] = [
    {
      href: `/${locale}/discover/games`,
      icon: Gamepad2,
      title: 'Juegos',
      subtitle: 'Explorá el catálogo IGDB',
    },
    {
      href: `/${locale}/discover/series`,
      icon: Tv,
      title: 'Series',
      subtitle: 'Descubrí nuevas series',
    },
    {
      href: `/${locale}/discover/movies`,
      icon: Film,
      title: 'Películas',
      subtitle: 'Catálogo cinematográfico',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map(({ href, icon: Icon, title, subtitle }) => (
        <Link
          key={href}
          href={href}
          className="group flex items-center gap-4 rounded-lg border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-amber-border)] hover:shadow-[var(--shadow-accent)]"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-amber-muted)]">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-[600] leading-tight">{title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  );
}
