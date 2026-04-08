import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';
import { Header } from '@/components/layout/header';
import { getPendingRequestCount } from '@/lib/actions/friends';

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect(`/${locale}/login`);
  }

  const [pendingCount] = await Promise.all([getPendingRequestCount(session.user.id!)]);

  const user = {
    id: session.user.id,
    name: session.user.name ?? null,
    username: session.user.username ?? null,
    image: session.user.image ?? null,
    level: session.user.level ?? 1,
    totalXp: session.user.totalXp ?? 0,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <Sidebar user={user} />

      {/* Main content area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64 min-w-0 max-w-full">
        <Header user={user} userId={user.id ?? ''} pendingRequestCount={pendingCount} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto pb-16 lg:pb-0">{children}</main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileNav />
    </div>
  );
}
