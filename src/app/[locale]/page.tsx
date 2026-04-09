import Link from 'next/link';
import { redirect } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { auth } from '@/auth';
import { Button } from '@/components/ui/button';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Redirect authenticated users to dashboard
  const session = await auth();
  if (session?.user) {
    redirect(`/${locale}/dashboard`);
  }

  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations('home');
  const locale = useLocale();

  return (
    <div className="flex flex-1 items-center overflow-y-auto px-8 py-12 pb-20 lg:pb-12">
      <div className="mx-auto w-full max-w-4xl">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left: text */}
          <div className="space-y-6">
            <h1 className="font-display text-5xl font-800 tracking-tight lg:text-6xl">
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
    </div>
  );
}
