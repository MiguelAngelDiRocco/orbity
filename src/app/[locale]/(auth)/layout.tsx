import { ThemeToggle } from '@/components/common/theme-toggle';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto p-4">
      {/* Gradient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-950/40 via-background to-background"
      />

      {/* Top-right: toggles (visible on mobile where sidebar is hidden) */}
      <div className="absolute right-4 top-4 flex items-center gap-1 lg:hidden">
        <LanguageToggle />
        <ThemeToggle />
      </div>

      {/* Card */}
      <div className="w-full max-w-md rounded-2xl border border-border/50 bg-card/80 p-8 shadow-2xl shadow-violet-900/10 backdrop-blur-sm">
        {children}
      </div>
    </div>
  );
}
