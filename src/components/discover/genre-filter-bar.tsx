'use client';

export type Genre = { id: number; name: string };

type Props = {
  genres: Genre[];
  selectedGenre: number | null;
  onChange: (genreId: number | null) => void;
};

export function GenreFilterBar({ genres, selectedGenre, onChange }: Props) {
  if (genres.length === 0) return null;

  const activeStyle = {
    backgroundColor: 'var(--color-amber)',
    border: '1px solid var(--color-amber-border)',
  };

  const pill = (active: boolean) =>
    [
      'shrink-0 rounded-full px-3 py-1 font-mono text-xs font-medium transition-colors',
      active
        ? 'text-black'
        : 'border border-border bg-card text-muted-foreground hover:text-foreground',
    ].join(' ');

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button
        onClick={() => onChange(null)}
        className={pill(selectedGenre === null)}
        style={selectedGenre === null ? activeStyle : undefined}
      >
        Todos
      </button>
      {genres.map((g) => (
        <button
          key={g.id}
          onClick={() => onChange(g.id)}
          className={pill(selectedGenre === g.id)}
          style={selectedGenre === g.id ? activeStyle : undefined}
        >
          {g.name}
        </button>
      ))}
    </div>
  );
}
