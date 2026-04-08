'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { updateGameProgress } from '@/lib/actions/tracking';

type Props = {
  entryId: string;
  userId: string;
  initialMinutes: number;
};

function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const LS_KEY = (id: string) => `orbita-timer-${id}`;

function restoreTimer(entryId: string): { running: boolean; elapsed: number } {
  if (typeof window === 'undefined') return { running: false, elapsed: 0 };
  try {
    const stored = localStorage.getItem(LS_KEY(entryId));
    if (!stored) return { running: false, elapsed: 0 };
    const { startedAt } = JSON.parse(stored) as { startedAt: number };
    const secondsSince = Math.floor((Date.now() - startedAt) / 1000);
    if (secondsSince > 0 && secondsSince < 86400) {
      return { running: true, elapsed: secondsSince };
    }
    localStorage.removeItem(LS_KEY(entryId));
  } catch {
    localStorage.removeItem(LS_KEY(entryId));
  }
  return { running: false, elapsed: 0 };
}

export function GameTimer({ entryId, userId, initialMinutes }: Props) {
  const [totalMinutes, setTotalMinutes] = useState(initialMinutes);
  const restored = restoreTimer(entryId);
  const [running, setRunning] = useState(restored.running);
  const [elapsed, setElapsed] = useState(restored.elapsed);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Tick every second when running
  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  const handleStart = useCallback(() => {
    setRunning(true);
    setElapsed(0);
    localStorage.setItem(LS_KEY(entryId), JSON.stringify({ startedAt: Date.now() }));
  }, [entryId]);

  const handleStop = useCallback(async () => {
    setRunning(false);
    localStorage.removeItem(LS_KEY(entryId));
    if (intervalRef.current) clearInterval(intervalRef.current);

    const minutesPlayed = Math.max(1, Math.round(elapsed / 60));
    const newTotal = totalMinutes + minutesPlayed;
    setTotalMinutes(newTotal);
    setElapsed(0);

    try {
      await updateGameProgress(entryId, userId, { totalMinutes: newTotal });
      toast.success(`+${minutesPlayed}m registrados`);
    } catch {
      toast.error('Error al guardar tiempo');
    }
  }, [elapsed, totalMinutes, entryId, userId]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">Tiempo jugado</span>
        <span className="font-mono text-lg font-semibold">{formatDuration(totalMinutes)}</span>
      </div>

      <div className="flex items-center gap-3">
        {running ? (
          <>
            <span className="flex-1 text-center font-mono text-2xl tabular-nums text-primary">
              {formatTimer(elapsed)}
            </span>
            <Button size="sm" variant="destructive" onClick={handleStop}>
              <Square className="mr-1 h-3.5 w-3.5" />
              Detener
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={handleStart} className="w-full">
            <Play className="mr-1 h-3.5 w-3.5" />
            Iniciar timer
          </Button>
        )}
      </div>
    </div>
  );
}
