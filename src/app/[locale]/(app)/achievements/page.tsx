import { useTranslations } from 'next-intl';
import { Trophy } from 'lucide-react';

export default function AchievementsPage() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 text-center min-h-[50vh]">
      <Trophy className="h-12 w-12 text-muted-foreground/40" />
      <h1 className="text-2xl font-bold">{t('achievements')}</h1>
      <p className="text-muted-foreground">{tCommon('comingSoon', { phase: '5' })}</p>
    </div>
  );
}
