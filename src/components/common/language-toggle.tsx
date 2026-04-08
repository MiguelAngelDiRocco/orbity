'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';

export function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggle = () => {
    router.replace(pathname, { locale: locale === 'es' ? 'en' : 'es' });
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggle}
      aria-label={locale === 'es' ? 'Switch to English' : 'Cambiar a Español'}
      className="font-mono text-xs font-semibold"
    >
      {locale === 'es' ? 'EN' : 'ES'}
    </Button>
  );
}
