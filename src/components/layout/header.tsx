'use client';

import { Search, Bell, Orbit } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserMenu } from '@/components/common/user-menu';

type HeaderUser = {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  level: number;
};

type HeaderProps = { user: HeaderUser };

export function Header({ user }: HeaderProps) {
  const t = useTranslations('common');

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-border/50 bg-background/80 px-4 backdrop-blur-sm lg:px-6">
      {/* Mobile: logo */}
      <div className="flex items-center gap-2 text-primary lg:hidden">
        <Orbit className="h-5 w-5" />
        <span className="font-bold tracking-tight">Orbita</span>
      </div>

      {/* Desktop: search bar */}
      <div className="hidden flex-1 lg:flex lg:justify-center">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder={t('search')} className="pl-9" aria-label={t('search')} />
        </div>
      </div>

      {/* Right side actions */}
      <div className="ml-auto flex items-center gap-2">
        {/* Mobile search */}
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t('search')}>
          <Search className="h-5 w-5" />
        </Button>

        {/* Notifications (placeholder) */}
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </Button>

        <UserMenu user={user} />
      </div>
    </header>
  );
}
