// Public routes — no auth guard. Sidebar and shell come from [locale]/layout.tsx.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
