'use client';

type Option<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
};

export function FilterTabs<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <div className="flex gap-1.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={[
            'rounded-full px-3 py-1 font-mono text-xs font-medium transition-colors',
            value === opt.value
              ? 'text-black'
              : 'border border-border bg-card text-muted-foreground hover:text-foreground',
          ].join(' ')}
          style={
            value === opt.value
              ? {
                  backgroundColor: 'var(--color-amber)',
                  border: '1px solid var(--color-amber-border)',
                }
              : undefined
          }
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
