'use client';

import { useState } from 'react';
import { Search, Bell } from 'lucide-react';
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
      <header className="sticky top-0 z-40 flex h-14 items-center gap-4 border-b border-border bg-background px-4 lg:px-6">
        {/* Mobile: logo */}
        <div className="flex items-center lg:hidden">
          <span className="font-display text-base font-700 tracking-tight">
            <span className="text-primary">·</span>Orbita
          </span>
        </div>

        {/* Desktop: search trigger */}
        <div className="hidden flex-1 lg:flex lg:justify-center">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex w-full max-w-sm items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
            aria-label={t('search')}
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t('search')} juegos, series, películas...</span>
          </button>
        </div>

        {/* Right side actions */}
        <div className="ml-auto flex items-center gap-1">
          {/* Mobile search */}
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-label={t('search')}
            onClick={() => setSearchOpen(true)}
          >
            <Search className="h-4 w-4" />
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="icon-sm" aria-label="Notifications" className="relative">
            <Bell className="h-4 w-4" />
            {pendingRequestCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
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
