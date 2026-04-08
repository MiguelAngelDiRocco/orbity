'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { StarRating } from './star-rating';
import { updateSeriesProgress } from '@/lib/actions/tracking';
import { removeSeriesEntry } from '@/lib/actions/library';

const STATUSES = [
  { value: 'BACKLOG', label: 'Backlog' },
  { value: 'WATCHING', label: 'Viendo' },
  { value: 'COMPLETED', label: 'Completado' },
  { value: 'ABANDONED', label: 'Abandonado' },
] as const;

type Props = {
  entry: {
    id: string;
    userId: string;
    status: string;
    rating: number | null;
    review: string | null;
  };
};

export function SeriesDetailForm({ entry }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(entry.status);
  const [rating, setRating] = useState<number | null>(entry.rating);
  const [review, setReview] = useState(entry.review ?? '');
  const [saving, setSaving] = useState(false);

  async function handleStatusChange(newStatus: string) {
    setStatus(newStatus);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic enum from Select value
      const statusValue = newStatus as any;
      await updateSeriesProgress(entry.id, entry.userId, { status: statusValue });
      router.refresh();
    } catch {
      toast.error('Error al actualizar estado');
    }
  }

  async function handleRating(value: number) {
    setRating(value);
    try {
      const result = await updateSeriesProgress(entry.id, entry.userId, { rating: value });
      if (result.xp) toast.success(`+${result.xp.xpGained} XP`);
    } catch {
      toast.error('Error al guardar puntuación');
    }
  }

  async function handleSaveReview() {
    setSaving(true);
    try {
      const result = await updateSeriesProgress(entry.id, entry.userId, { review: review || null });
      if (result.xp) toast.success(`+${result.xp.xpGained} XP`);
      toast.success('Reseña guardada');
    } catch {
      toast.error('Error al guardar reseña');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm('¿Eliminar esta serie de tu biblioteca?')) return;
    try {
      await removeSeriesEntry(entry.id, entry.userId);
      toast.success('Eliminado de la biblioteca');
      router.back();
    } catch {
      toast.error('Error al eliminar');
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium">Estado</label>
        <Select value={status} onValueChange={handleStatusChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <div className="space-y-2">
        <label className="text-sm font-medium">Puntuación</label>
        <StarRating value={rating} onChange={handleRating} />
      </div>

      <Separator />

      <div className="space-y-2">
        <label className="text-sm font-medium">Reseña</label>
        <Textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder="¿Qué te pareció?"
          maxLength={500}
          rows={4}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{review.length}/500</span>
          <Button size="sm" onClick={handleSaveReview} disabled={saving}>
            Guardar reseña
          </Button>
        </div>
      </div>

      <Separator />

      <Button variant="destructive" size="sm" onClick={handleDelete} className="w-full">
        <Trash2 className="mr-2 h-4 w-4" />
        Eliminar de biblioteca
      </Button>
    </div>
  );
}
