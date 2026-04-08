import { useTranslations } from 'next-intl';
import { Users } from 'lucide-react';

export default function FriendsPage() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 text-center min-h-[50vh]">
      <Users className="h-12 w-12 text-muted-foreground/40" />
      <h1 className="text-2xl font-bold">{t('friends')}</h1>
      <p className="text-muted-foreground">{tCommon('comingSoon', { phase: '6' })}</p>
    </div>
  );
}
