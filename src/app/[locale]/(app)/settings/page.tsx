import { Settings } from 'lucide-react';
import { auth } from '@/auth';
import { db } from '@/lib/db';
import { SettingsTabs } from '@/components/settings/settings-tabs';

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id ?? '';

  const [user, profile] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } }),
    db.profile.findUnique({ where: { userId }, select: { visibility: true } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Configuración</h1>
      </div>

      <SettingsTabs
        userId={userId}
        visibility={profile?.visibility ?? 'PUBLIC'}
        hasPassword={!!user?.passwordHash}
      />
    </div>
  );
}
