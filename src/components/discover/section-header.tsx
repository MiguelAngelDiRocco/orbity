import Link from 'next/link';

type Props = {
  title: string;
  href?: string;
  hrefLabel?: string;
};

export function SectionHeader({ title, href, hrefLabel = 'Ver todos' }: Props) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-display text-xl font-[600] tracking-tight">{title}</h2>
      {href && (
        <Link
          href={href}
          className="shrink-0 font-mono text-xs text-muted-foreground transition-colors hover:text-primary"
        >
          {hrefLabel} →
        </Link>
      )}
    </div>
  );
}
