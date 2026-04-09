import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { auth } from '@/auth';
import { Sidebar } from '@/components/layout/sidebar';
import { PublicSidebar } from '@/components/layout/public-sidebar';
import { PublicMobileNav } from '@/components/layout/public-mobile-nav';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = (await import(`../../../messages/${locale}.json`)).default;
  const session = await auth();

  const user = session?.user
    ? {
        name: session.user.name ?? null,
        username: session.user.username ?? null,
        image: session.user.image ?? null,
        level: session.user.level ?? 1,
        totalXp: session.user.totalXp ?? 0,
      }
    : null;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Sidebar: authenticated or public */}
        {user ? <Sidebar user={user} /> : <PublicSidebar />}

        {/* Content area — single scroll container for all routes */}
        <div className="flex flex-1 flex-col lg:pl-64 min-w-0 min-h-0 max-w-full overflow-x-hidden overflow-y-auto">
          {children}
        </div>

        {/* Mobile nav for unauthenticated users */}
        {!user && <PublicMobileNav />}
      </div>
    </NextIntlClientProvider>
  );
}
