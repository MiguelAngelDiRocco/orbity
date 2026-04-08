import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Gamepad2, Tv, Film } from 'lucide-react';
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
      <header className="flex h-14 items-center justify-between border-b border-border px-6">
        <span className="font-display text-base font-700 tracking-tight">
          <span className="text-primary">·</span>Orbita
        </span>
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
        <section className="px-6 py-24 sm:py-32">
          <div className="mx-auto max-w-4xl">
            <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
              {/* Left: text */}
              <div className="space-y-6">
                <h1 className="font-display text-4xl font-800 tracking-tight sm:text-5xl lg:text-6xl">
                  Tu ocio,
                  <br />
                  <span className="text-primary">cuantificado.</span>
                </h1>
                <p className="max-w-md text-lg text-muted-foreground">{t('subtitle')}</p>
                <div className="flex flex-wrap gap-3">
                  <Button size="lg" asChild>
                    <Link href={`/${locale}/register`}>{t('cta')}</Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link href={`/${locale}/login`}>{t('ctaLogin')}</Link>
                  </Button>
                </div>
              </div>

              {/* Right: mock stat card */}
              <div className="hidden lg:block">
                <div className="rotate-[-2deg] rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-md)]">
                  <p className="mb-4 font-display text-sm font-600 text-muted-foreground">
                    Esta semana
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="font-mono text-3xl font-medium text-primary">24h</p>
                      <p className="text-xs text-muted-foreground">Jugadas</p>
                    </div>
                    <div>
                      <p className="font-mono text-3xl font-medium">12</p>
                      <p className="text-xs text-muted-foreground">Episodios</p>
                    </div>
                    <div>
                      <p className="font-mono text-3xl font-medium">3</p>
                      <p className="text-xs text-muted-foreground">Películas</p>
                    </div>
                    <div>
                      <p className="font-mono text-3xl font-medium text-primary">+540</p>
                      <p className="text-xs text-muted-foreground">XP</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats row */}
        <section className="border-y border-border px-6 py-8">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-8 text-center sm:gap-16">
            {[
              { num: '2,847', label: 'juegos trackeados' },
              { num: '156h', label: 'esta semana' },
              { num: '48', label: 'logros desbloqueados' },
            ].map(({ num, label }, i) => (
              <div key={label} className="flex items-center gap-8">
                {i > 0 && <span className="hidden h-8 w-px bg-border sm:block" />}
                <div>
                  <p className="font-mono text-2xl font-medium">{num}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="mb-10">
              <h2 className="font-display text-2xl font-700 sm:text-3xl">{t('featuresTitle')}</h2>
              <p className="mt-2 text-muted-foreground">{t('featuresSubtitle')}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { icon: Gamepad2, title: t('games'), desc: t('gamesDesc') },
                { icon: Tv, title: t('series'), desc: t('seriesDesc') },
                { icon: Film, title: t('movies'), desc: t('moviesDesc') },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <h3 className="font-display font-600">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border px-6 py-16 text-center">
          <div className="mx-auto max-w-xl space-y-4">
            <h2 className="font-display text-2xl font-700 sm:text-3xl">{t('cta')}</h2>
            <Button size="lg" asChild>
              <Link href={`/${locale}/register`}>{t('cta')}</Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-6 text-center text-sm text-muted-foreground">
        <span>
          <span className="font-display font-600">
            <span className="text-primary">·</span>Orbita
          </span>{' '}
          © {new Date().getFullYear()} · {t('footerRights')}
        </span>
      </footer>
    </div>
  );
}
