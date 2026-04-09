'use client';

import { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';

// ─── Genre lists ──────────────────────────────────────────────────────────────

const TV_GENRES = [
  { id: 10759, name: 'Acción & Aventura' },
  { id: 16, name: 'Animación' },
  { id: 35, name: 'Comedia' },
  { id: 80, name: 'Crimen' },
  { id: 18, name: 'Drama' },
  { id: 10765, name: 'Sci-Fi & Fantasía' },
  { id: 99, name: 'Documental' },
  { id: 9648, name: 'Misterio' },
  { id: 10764, name: 'Reality' },
  { id: 10768, name: 'Guerra & Política' },
];

const MOVIE_GENRES = [
  { id: 28, name: 'Acción' },
  { id: 35, name: 'Comedia' },
  { id: 27, name: 'Terror' },
  { id: 18, name: 'Drama' },
  { id: 878, name: 'Ciencia Ficción' },
  { id: 16, name: 'Animación' },
  { id: 53, name: 'Thriller' },
  { id: 14, name: 'Fantasía' },
  { id: 80, name: 'Crimen' },
  { id: 99, name: 'Documental' },
];

const ALL_GENRES = [
  { id: { tv: 35, movie: 35 }, name: 'Comedia' },
  { id: { tv: 18, movie: 18 }, name: 'Drama' },
  { id: { tv: 80, movie: 80 }, name: 'Crimen' },
  { id: { tv: 16, movie: 16 }, name: 'Animación' },
  { id: { tv: 99, movie: 99 }, name: 'Documental' },
  { id: { tv: 9648, movie: 53 }, name: 'Thriller/Misterio' },
  { id: { tv: 10759, movie: 28 }, name: 'Acción' },
  { id: { tv: 10765, movie: 878 }, name: 'Sci-Fi' },
  { id: { tv: 10765, movie: 14 }, name: 'Fantasía' },
  { id: { tv: null, movie: 27 }, name: 'Terror' },
];

const GAME_GENRES = [
  { id: 5, name: 'Shooter' },
  { id: 12, name: 'RPG' },
  { id: 15, name: 'Estrategia' },
  { id: 31, name: 'Aventura' },
  { id: 14, name: 'Deportes' },
  { id: 8, name: 'Plataformas' },
  { id: 4, name: 'Lucha' },
  { id: 13, name: 'Simulación' },
  { id: 10, name: 'Carreras' },
  { id: 32, name: 'Indie' },
];

// ─── Types ────────────────────────────────────────────────────────────────────

export type GenrePayload = {
  id: number;
  tvId: number | null;
  movieId: number | null;
  name: string;
} | null;

type Props = {
  activeFilter: 'all' | 'tv' | 'movie' | 'game';
  selectedGenreId: number | null;
  onGenreSelect: (payload: GenrePayload) => void;
};

// ─── Component ────────────────────────────────────────────────────────────────

export function GenreDropdown({ activeFilter, selectedGenreId, onGenreSelect }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Close on Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Build item list based on activeFilter
  const items: { displayId: number; label: string; payload: GenrePayload }[] = (() => {
    if (activeFilter === 'tv') {
      return TV_GENRES.map((g) => ({
        displayId: g.id,
        label: g.name,
        payload: { id: g.id, tvId: g.id, movieId: null, name: g.name },
      }));
    }
    if (activeFilter === 'movie') {
      return MOVIE_GENRES.map((g) => ({
        displayId: g.id,
        label: g.name,
        payload: { id: g.id, tvId: null, movieId: g.id, name: g.name },
      }));
    }
    if (activeFilter === 'game') {
      return GAME_GENRES.map((g) => ({
        displayId: g.id,
        label: g.name,
        payload: { id: g.id, tvId: null, movieId: null, name: g.name },
      }));
    }
    // 'all'
    return ALL_GENRES.map((g) => {
      const primaryId = g.id.tv ?? g.id.movie!;
      return {
        displayId: primaryId,
        label: g.name,
        payload: { id: primaryId, tvId: g.id.tv, movieId: g.id.movie, name: g.name },
      };
    });
  })();

  const selectedItem = items.find((i) => i.displayId === selectedGenreId);
  const isActive = selectedGenreId !== null && selectedItem != null;

  function handleSelect(item: (typeof items)[0]) {
    // Click on already-active genre → deselect
    if (item.displayId === selectedGenreId) {
      onGenreSelect(null);
    } else {
      onGenreSelect(item.payload);
    }
    setOpen(false);
  }

  const activeStyle = {
    backgroundColor: 'var(--color-amber)',
    borderColor: 'var(--color-amber)',
    color: 'black',
  };

  return (
    <div ref={ref} className="relative shrink-0">
      {/* Trigger button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          'flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium transition-colors',
          isActive
            ? ''
            : 'border border-border bg-card text-muted-foreground hover:text-foreground',
        ].join(' ')}
        style={isActive ? activeStyle : undefined}
      >
        <span>🎭</span>
        <span>{isActive ? selectedItem!.label : 'Género'}</span>
        {isActive ? (
          <span
            role="button"
            tabIndex={-1}
            className="ml-0.5 flex items-center opacity-70 hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              onGenreSelect(null);
              setOpen(false);
            }}
          >
            <X className="h-3 w-3" />
          </span>
        ) : (
          <span className="text-[10px] opacity-50">▼</span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-1.5 overflow-y-auto rounded-lg border border-border bg-card shadow-lg"
          style={{ minWidth: 280, maxHeight: 300 }}
        >
          <div className="grid grid-cols-2 gap-1.5 p-3">
            {items.map((item) => {
              const itemActive = item.displayId === selectedGenreId;
              return (
                <button
                  key={item.displayId}
                  onClick={() => handleSelect(item)}
                  className={[
                    'rounded-full px-3 py-1.5 text-left font-mono text-xs font-medium transition-colors',
                    itemActive
                      ? ''
                      : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                  ].join(' ')}
                  style={itemActive ? activeStyle : undefined}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
