import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { PART_LABELS } from '@/lib/constants';
import { resolveCachedResourceUrl } from '@/lib/resourceCache';
import type { SongResource } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

interface ImageLightboxProps {
  images: SongResource[];
  initialIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImageLightbox({
  images,
  initialIndex,
  open,
  onOpenChange,
}: ImageLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [resolvedImage, setResolvedImage] = useState<{
    storagePath: string;
    src: string | null;
  } | null>(null);

  const current = images[index];

  useEffect(() => {
    if (!open || !current) return;

    let cancelled = false;
    const storagePath = current.storage_path;

    resolveCachedResourceUrl(storagePath, current.url)
      .then((url) => {
        if (!cancelled) {
          setResolvedImage({ storagePath, src: url });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedImage({ storagePath, src: current.url ?? null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, current]);

  const loading = Boolean(
    open && current && resolvedImage?.storagePath !== current.storage_path
  );
  const resolvedSrc =
    current && resolvedImage?.storagePath === current.storage_path
      ? resolvedImage.src
      : null;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
        setZoom(1);
      } else if (e.key === 'ArrowRight') {
        setIndex((i) => Math.min(images.length - 1, i + 1));
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, images.length]);

  if (!current) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] max-w-4xl flex-col gap-3 p-4 sm:max-w-4xl">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-8">
          <div className="flex min-w-0 items-center gap-2">
            <DialogTitle className="truncate text-base">
              {current.name}
            </DialogTitle>
            <Badge variant="secondary" className="shrink-0">
              {PART_LABELS[current.part]}
            </Badge>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {index + 1} / {images.length}
          </span>
        </DialogHeader>

        {/* Scrollable Image Container */}
        <div className="flex-1 overflow-auto rounded-lg border bg-muted/20 p-4">
          <div className="flex min-h-full items-start justify-center">
            {loading ? (
              <Skeleton className="h-96 w-full max-w-xl" />
            ) : resolvedSrc ? (
              <img
                src={resolvedSrc}
                alt={current.name}
                style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}
                className="rounded shadow-sm transition-[width] duration-150"
              />
            ) : null}
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-1.5">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={index === 0}
              onClick={() => {
                setIndex((i) => i - 1);
                setZoom(1);
              }}
            >
              <ChevronLeft data-icon="inline-start" />
              Prev
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={index >= images.length - 1}
              onClick={() => {
                setIndex((i) => i + 1);
                setZoom(1);
              }}
            >
              Next
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={zoom <= 0.5}
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              aria-label="Zoom out"
            >
              <ZoomOut />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={zoom >= 3}
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              aria-label="Zoom in"
            >
              <ZoomIn />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom"
            >
              <RotateCcw />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
