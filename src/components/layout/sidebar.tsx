'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { LayoutDashboard, Gamepad2, Tv, Film, Trophy, Users, BarChart3 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserMenu } from '@/components/common/user-menu';
import { xpProgress } from '@/lib/xp';
import { cn } from '@/lib/utils';

type SidebarUser = {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  level: number;
  totalXp: number;
};

type SidebarProps = { user: SidebarUser };

export function Sidebar({ user }: SidebarProps) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();

  const navItems = [
    { href: `/${locale}/dashboard`, icon: LayoutDashboard, label: t('dashboard') },
    { href: `/${locale}/games`, icon: Gamepad2, label: t('games') },
    { href: `/${locale}/series`, icon: Tv, label: t('series') },
    { href: `/${locale}/movies`, icon: Film, label: t('movies') },
    { href: `/${locale}/achievements`, icon: Trophy, label: t('achievements') },
    { href: `/${locale}/leaderboard`, icon: BarChart3, label: t('rankings') },
    { href: `/${locale}/friends`, icon: Users, label: t('friends') },
  ];

  const progress = xpProgress(user.totalXp);

  return (
    <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-r lg:border-border lg:bg-card">
      {/* Logo */}
      <div className="flex h-16 items-center gap-1 border-b border-border px-6">
        <span className="font-display text-lg font-800 tracking-tight">
          <span className="text-primary">·</span>Orbita
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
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
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 flex-shrink-0">
            <AvatarImage src={user.image ?? undefined} />
            <AvatarFallback className="bg-primary/20 text-xs font-semibold text-primary">
              {(user.username ?? user.name ?? '?')[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.username ?? user.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              Nv. {user.level} · {user.totalXp.toLocaleString()} XP
            </p>
            {/* XP progress bar */}
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-sm bg-muted">
              <div
                className="h-full rounded-sm bg-primary transition-all"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>

          <UserMenu user={user} />
        </div>
      </div>
    </aside>
  );
}
