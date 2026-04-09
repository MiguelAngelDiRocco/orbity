'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  LayoutDashboard,
  Gamepad2,
  Tv,
  Film,
  Trophy,
  Users,
  BarChart3,
  ChevronDown,
  LogOut,
  User,
  Settings,
  Newspaper,
  TrendingUp,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { xpProgress } from '@/lib/xp';
import { logoutUser } from '@/lib/actions/auth';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type SidebarUser = {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  level: number;
  totalXp: number;
};

type NavItem = {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  subtitle?: string;
};

type NavSection = {
  key: string;
  title: string;
  items: NavItem[];
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function userInitials(username?: string | null, name?: string | null): string {
  const str = username ?? name ?? '?';
  return str.slice(0, 2).toUpperCase();
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function SimpleNavItem({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
      aria-current={active ? 'page' : undefined}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
      )}
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </Link>
  );
}

function SectionNavItem({
  href,
  icon: Icon,
  label,
  subtitle,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  subtitle?: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'relative flex items-center gap-2.5 rounded-md px-3 py-2 pl-5 text-sm transition-colors',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
      aria-current={active ? 'page' : undefined}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
      )}
      <Icon className="h-4 w-4 shrink-0" />
      {subtitle ? (
        <div className="min-w-0">
          <p className="text-sm font-[500] leading-tight">{label}</p>
          <p className="text-[10px] leading-tight text-muted-foreground/60">{subtitle}</p>
        </div>
      ) : (
        <span>{label}</span>
      )}
    </Link>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

export function Sidebar({ user }: { user: SidebarUser }) {
  const locale = useLocale();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const progress = xpProgress(user.totalXp);

  function toggle(key: string) {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(href + '/');
  }

  const sections: NavSection[] = [
    {
      key: 'discover',
      title: 'DESCUBRIR',
      items: [
        {
          href: `/${locale}/discover/series`,
          icon: Tv,
          label: 'Series & Películas',
          subtitle: 'Catálogo TMDB',
        },
        {
          href: `/${locale}/discover/games`,
          icon: Gamepad2,
          label: 'Videojuegos',
          subtitle: 'Catálogo IGDB',
        },
      ],
    },
    {
      key: 'collection',
      title: 'MI COLECCIÓN',
      items: [
        { href: `/${locale}/series`, icon: Tv, label: 'Mis Series' },
        { href: `/${locale}/movies`, icon: Film, label: 'Mis Películas' },
        { href: `/${locale}/games`, icon: Gamepad2, label: 'Mis Juegos' },
      ],
    },
    {
      key: 'community',
      title: 'COMUNIDAD',
      items: [
        { href: `/${locale}/friends`, icon: Users, label: 'Amigos' },
        { href: `/${locale}/feed`, icon: Newspaper, label: 'Feed' },
        { href: `/${locale}/rankings`, icon: BarChart3, label: 'Ranking' },
      ],
    },
    {
      key: 'stats',
      title: 'LOGROS Y STATS',
      items: [
        { href: `/${locale}/achievements`, icon: Trophy, label: 'Logros' },
        { href: `/${locale}/dashboard`, icon: TrendingUp, label: 'Estadísticas' },
      ],
    },
    {
      key: 'account',
      title: 'CUENTA',
      items: [
        { href: `/${locale}/profile`, icon: User, label: 'Mi perfil' },
        { href: `/${locale}/settings`, icon: Settings, label: 'Configuración' },
      ],
    },
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-r lg:border-border lg:bg-card">
      {/* ── Logo ──────────────────────────────────────────────────────────── */}
      <div className="flex h-14 shrink-0 items-center border-b border-border px-5">
        <Link
          href={`/${locale}/dashboard`}
          className="font-display text-lg font-800 tracking-tight"
        >
          <span className="text-primary">·</span>Orbita
        </Link>
      </div>

      {/* ── Profile card ──────────────────────────────────────────────────── */}
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarImage src={user.image ?? undefined} />
            <AvatarFallback className="bg-[var(--color-amber-muted)] font-mono text-xs font-medium text-primary">
              {userInitials(user.username, user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-[600] leading-tight">
              {user.username ?? user.name ?? 'Usuario'}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground">Nivel {progress.level}</p>
            {/* XP progress bar */}
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
            <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              {progress.current.toLocaleString('es-AR')} / {progress.needed.toLocaleString('es-AR')}{' '}
              XP
            </p>
          </div>
        </div>
      </div>

      {/* ── Navigation ────────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
        {/* Inicio */}
        <div className="mb-1">
          <SimpleNavItem
            href={`/${locale}/dashboard`}
            icon={LayoutDashboard}
            label="Inicio"
            active={pathname === `/${locale}/dashboard`}
          />
        </div>

        {/* Collapsible sections */}
        {sections.map((section) => {
          const isOpen = !(collapsed[section.key] ?? false);
          return (
            <div key={section.key} className="mb-2">
              <button
                onClick={() => toggle(section.key)}
                className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition-colors hover:bg-muted/30"
              >
                <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground/50">
                  {section.title}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3 w-3 text-muted-foreground/40 transition-transform duration-200',
                    !isOpen && '-rotate-90',
                  )}
                />
              </button>

              {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {section.items.map(({ href, icon, label, subtitle }) => (
                    <SectionNavItem
                      key={href}
                      href={href}
                      icon={icon}
                      label={label}
                      subtitle={subtitle}
                      active={isActive(href)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── Sign out ──────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-border p-3">
        <button
          onClick={() => logoutUser()}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-destructive"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
