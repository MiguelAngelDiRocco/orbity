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

type HeaderProps = { user: HeaderUser; userId: string };

export function Header({ user, userId }: HeaderProps) {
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

          {/* Notifications (placeholder) */}
          <Button variant="ghost" size="icon" aria-label="Notifications">
            <Bell className="h-5 w-5" />
          </Button>

          <UserMenu user={user} />
        </div>
      </header>

      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} userId={userId} />
    </>
  );
}
