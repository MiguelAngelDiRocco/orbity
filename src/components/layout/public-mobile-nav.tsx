'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Home, LogIn, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PublicMobileNav() {
  const locale = useLocale();
  const pathname = usePathname();

  const items = [
    { href: `/${locale}`, icon: Home, label: 'Inicio', exact: true },
    { href: `/${locale}/login`, icon: LogIn, label: 'Iniciar sesión' },
    { href: `/${locale}/register`, icon: UserPlus, label: 'Registrarse' },
  ];

  return (
    <nav
      aria-label="Public mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 flex h-14 items-center border-t border-border bg-card lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {items.map(({ href, icon: Icon, label, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);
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
