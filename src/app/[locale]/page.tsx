import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Orbit, Gamepad2, Tv, Film, Trophy, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { LanguageToggle } from '@/components/common/language-toggle';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations('home');
  const locale = useLocale();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border/50 bg-background/80 px-6 backdrop-blur-sm">
        <div className="flex items-center gap-2 text-primary">
          <Orbit className="h-5 w-5" />
          <span className="text-lg font-bold tracking-tight">Orbita</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/${locale}/login`}>{t('ctaLogin')}</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href={`/${locale}/register`}>{t('cta')}</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center sm:py-32">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">
            {t('tagline')
              .split('\n')
              .map((line, i) => (
                <span
                  key={i}
                  className={
                    i === 1
                      ? 'block bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent'
                      : 'block'
                  }
                >
                  {line}
                </span>
              ))}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{t('subtitle')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link href={`/${locale}/register`}>{t('cta')}</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href={`/${locale}/login`}>{t('ctaLogin')}</Link>
            </Button>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-border/50 bg-card/30 px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold sm:text-3xl">{t('featuresTitle')}</h2>
              <p className="mt-2 text-muted-foreground">{t('featuresSubtitle')}</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { icon: Gamepad2, title: t('games'), desc: t('gamesDesc') },
                { icon: Tv, title: t('series'), desc: t('seriesDesc') },
                { icon: Film, title: t('movies'), desc: t('moviesDesc') },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex flex-col gap-3 rounded-xl border border-border/50 bg-card p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* XP section */}
        <section className="px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="grid items-center gap-8 sm:grid-cols-2">
              <div className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">{t('xpTitle')}</h2>
                <p className="text-muted-foreground">{t('xpSubtitle')}</p>
              </div>
              <div className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Trophy className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">{t('socialTitle')}</h2>
                <p className="text-muted-foreground">{t('socialSubtitle')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border/50 bg-card/30 px-6 py-16 text-center">
          <div className="mx-auto max-w-xl space-y-4">
            <h2 className="text-2xl font-bold sm:text-3xl">{t('cta')}</h2>
            <Button size="lg" asChild>
              <Link href={`/${locale}/register`}>{t('cta')}</Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 px-6 py-6 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2">
          <Orbit className="h-4 w-4" />
          <span>
            Orbita © {new Date().getFullYear()} · {t('footerRights')}
          </span>
        </div>
      </footer>
    </div>
  );
}
