'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  Home,
  LogIn,
  UserPlus,
  Tv,
  Gamepad2,
  Library,
  Users,
  BarChart3,
  User,
  Lock,
  Info,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function PublicSidebar() {
  const t = useTranslations('nav');
  const tHome = useTranslations('home');
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-r lg:border-border lg:bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-1 border-b border-border px-6">
        <Link href={`/${locale}`} className="font-display text-lg font-800 tracking-tight">
          <span className="text-primary">·</span>Orbita
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Public navigation">
        {/* Home */}
        <NavLink href={`/${locale}`} icon={Home} label={t('home')} pathname={pathname} exact />

        <Divider />

        {/* Auth */}
        <NavLink href={`/${locale}/login`} icon={LogIn} label={t('login')} pathname={pathname} />
        <NavLink
          href={`/${locale}/register`}
          icon={UserPlus}
          label={t('register')}
          pathname={pathname}
        />

        <Divider />

        {/* Discover */}
        <SectionLabel icon={ChevronDown} label={t('discover')} />
        <NavLink
          href={`/${locale}/discover/series`}
          icon={Tv}
          label="Series &amp; Películas"
          subtitle="Catálogo TMDB"
          pathname={pathname}
        />
        <NavLink
          href={`/${locale}/discover/games`}
          icon={Gamepad2}
          label={tHome('games')}
          pathname={pathname}
        />

        <Divider />

        {/* Locked items */}
        <LockedItem icon={Library} label={t('collection')} href={`/${locale}/register`} />
        <LockedItem icon={Users} label={t('community')} href={`/${locale}/register`} />
        <LockedItem icon={BarChart3} label={t('rankings')} href={`/${locale}/register`} />
        <LockedItem icon={User} label={t('account')} href={`/${locale}/register`} />

        <Divider />

        {/* Info */}
        <SectionLabel icon={ChevronDown} label={t('info')} />
        <NavLink
          href={`/${locale}`}
          icon={Info}
          label={t('aboutOrbita')}
          pathname={pathname}
          exact
        />
      </nav>
    </aside>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function NavLink({
  href,
  icon: Icon,
  label,
  subtitle,
  pathname,
  exact,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  subtitle?: string;
  pathname: string;
  exact?: boolean;
}) {
  const isActive = exact ? pathname === href : pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={cn(
        'relative flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors rounded-md',
        isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-primary" />
      )}
      <Icon className="h-4 w-4 flex-shrink-0" />
      {subtitle ? (
        <span className="flex flex-col">
          <span>{label}</span>
          <span className="text-[10px] font-normal text-muted-foreground/60">{subtitle}</span>
        </span>
      ) : (
        label
      )}
    </Link>
  );
}

function LockedItem({
  icon: Icon,
  label,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group relative flex items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground/50 transition-colors rounded-md hover:text-muted-foreground"
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {label}
      <Lock className="ml-auto h-3 w-3 opacity-60" />
    </Link>
  );
}

function Divider() {
  return <div className="my-2 h-px bg-border" />;
}

function SectionLabel({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/60">
      {label}
      <Icon className="h-3 w-3" />
    </div>
  );
}
