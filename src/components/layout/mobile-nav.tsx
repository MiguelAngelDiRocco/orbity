'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { LayoutDashboard, Gamepad2, Tv, Film, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();

  const items = [
    { href: `/${locale}/dashboard`, icon: LayoutDashboard, label: t('dashboard') },
    { href: `/${locale}/games`, icon: Gamepad2, label: t('games') },
    { href: `/${locale}/series`, icon: Tv, label: t('series') },
    { href: `/${locale}/movies`, icon: Film, label: t('movies') },
    { href: `/${locale}/profile`, icon: User, label: t('profile') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 flex h-14 items-center border-t border-border bg-card lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {items.map(({ href, icon: Icon, label }) => {
        const isActive = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground',
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className="h-4.5 w-4.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
