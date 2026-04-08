'use client';

import { useState } from 'react';
import { Search, Bell, Orbit } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { UserMenu } from '@/components/common/user-menu';
import { SearchModal } from '@/components/search/search-modal';

type HeaderUser = {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  level: number;
};

type HeaderProps = { user: HeaderUser; userId: string; pendingRequestCount?: number };

export function Header({ user, userId, pendingRequestCount = 0 }: HeaderProps) {
  const t = useTranslations('common');
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-border/50 bg-background/80 px-4 backdrop-blur-sm lg:px-6">
        {/* Mobile: logo */}
        <div className="flex items-center gap-2 text-primary lg:hidden">
          <Orbit className="h-5 w-5" />
          <span className="font-bold tracking-tight">Orbita</span>
        </div>

        {/* Desktop: search trigger */}
        <div className="hidden flex-1 lg:flex lg:justify-center">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex w-full max-w-sm items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            aria-label={t('search')}
          >
            <Search className="h-4 w-4" />
            <span>{t('search')} juegos, series, películas...</span>
          </button>
        </div>

        {/* Right side actions */}
        <div className="ml-auto flex items-center gap-2">
          {/* Mobile search */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t('search')}
            onClick={() => setSearchOpen(true)}
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
            <Bell className="h-5 w-5" />
            {pendingRequestCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {pendingRequestCount > 9 ? '9+' : pendingRequestCount}
              </span>
            )}
          </Button>

          <UserMenu user={user} />
        </div>
      </header>

      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} userId={userId} />
    </>
  );
}
