import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Gamepad2, Tv, Film } from 'lucide-react';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations('home');

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            {t('title')}
          </span>
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{t('subtitle')}</p>
      </div>
      <div className="flex gap-6">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Gamepad2 className="h-8 w-8" />
          <span className="text-sm">{t('games')}</span>
        </div>
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Tv className="h-8 w-8" />
          <span className="text-sm">{t('series')}</span>
        </div>
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Film className="h-8 w-8" />
          <span className="text-sm">{t('movies')}</span>
        </div>
      </div>
    </div>
  );
}
