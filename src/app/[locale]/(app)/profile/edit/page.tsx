import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { getTranslations, getLocale } from 'next-intl/server';
import { ProfileEditForm } from '@/components/profile/profile-edit-form';

export default async function ProfileEditPage() {
  const [t, locale, session] = await Promise.all([getTranslations('profile'), getLocale(), auth()]);

  if (!session?.user?.id) {
    redirect(`/${locale}/login`);
  }

  const userData = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      username: true,
      profile: {
        select: {
          bio: true,
          avatarUrl: true,
          visibility: true,
        },
      },
    },
  });

  if (!userData) redirect(`/${locale}/login`);

  return (
    <div className="mx-auto max-w-lg space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">{t('editTitle')}</h1>
      </div>

      <ProfileEditForm
        currentUsername={userData.username ?? null}
        currentBio={userData.profile?.bio ?? null}
        currentAvatarUrl={userData.profile?.avatarUrl ?? null}
        currentVisibility={userData.profile?.visibility ?? 'PUBLIC'}
      />
    </div>
  );
}
