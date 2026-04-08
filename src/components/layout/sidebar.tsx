'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { LayoutDashboard, Gamepad2, Tv, Film, Trophy, Users, BarChart3, Orbit } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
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
    <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-r lg:border-border/50 lg:bg-card/50 lg:backdrop-blur-sm">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-border/50 px-6">
        <Orbit className="h-5 w-5 text-primary" />
        <span className="text-lg font-bold tracking-tight">Orbita</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-border/50 p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 flex-shrink-0">
            <AvatarImage src={user.image ?? undefined} />
            <AvatarFallback className="bg-primary/20 text-xs font-semibold text-primary">
              {(user.username ?? user.name ?? '?')[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.username ?? user.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              Nv. {user.level} · {user.totalXp.toLocaleString()} XP
            </p>
            <Progress
              value={progress.percentage}
              className="mt-1 h-1"
              aria-label={`XP progress: ${progress.percentage}%`}
            />
          </div>

          <UserMenu user={user} />
        </div>
      </div>
    </aside>
  );
}
