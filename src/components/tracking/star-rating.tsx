'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  value: number | null;
  onChange: (value: number) => void;
  max?: number;
  disabled?: boolean;
};

export function StarRating({ value, onChange, max = 10, disabled }: Props) {
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1;
        const filled = starValue <= (hover ?? value ?? 0);

        return (
          <button
            key={i}
            type="button"
            disabled={disabled}
            className={cn(
              'p-0.5 transition-colors',
              disabled ? 'cursor-default' : 'cursor-pointer hover:scale-110',
            )}
            onMouseEnter={() => !disabled && setHover(starValue)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onChange(starValue)}
            aria-label={`${starValue} de ${max}`}
          >
            <Star
              className={cn(
                'h-5 w-5',
                filled ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30',
              )}
            />
          </button>
        );
      })}
      {value && (
        <span className="ml-2 font-mono text-sm text-muted-foreground">
          {value}/{max}
        </span>
      )}
    </div>
  );
}
