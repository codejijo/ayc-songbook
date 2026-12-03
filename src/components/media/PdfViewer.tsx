import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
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

interface PdfViewerProps {
  resource: SongResource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PdfViewer({ resource, open, onOpenChange }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dynamically load pdfjs-dist only when the PDF viewer is opened
  useEffect(() => {
    if (!open || !resource) return;

    let cancelled = false;
    let loadedDoc: PDFDocumentProxy | null = null;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      setPageNumber(1);
      setNumPages(0);
      setResolvedUrl(null);

      try {
        const [cachedUrl, pdfjsLib, workerModule] = await Promise.all([
          resolveCachedResourceUrl(resource.storage_path, resource.url),
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        ]);

        if (cancelled) return;
        setResolvedUrl(cachedUrl);

        pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

        const loadingTask = pdfjsLib.getDocument({ url: cachedUrl });
        loadedDoc = await loadingTask.promise;

        if (cancelled) {
          loadedDoc.cleanup();
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load PDF');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (loadedDoc) {
        loadedDoc.cleanup();
      }
      setPdfDoc(null);
    };
  }, [open, resource]);

  // Render the active page onto the canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let renderTask: RenderTask | null = null;
    let cancelled = false;

    const renderPage = async () => {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;

      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;

      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      context.setTransform(outputScale, 0, 0, outputScale, 0, 0);

      renderTask = page.render({
        canvasContext: context,
        canvas,
        viewport,
      });

      try {
        await renderTask.promise;
      } catch {
        // Ignore cancelled render errors when switching pages quickly
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, scale]);

  if (!resource) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[90vh] max-w-4xl flex-col gap-3 p-4 sm:max-w-4xl">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-8">
          <div className="flex min-w-0 items-center gap-2">
            <DialogTitle className="truncate text-base">
              {resource.name}
            </DialogTitle>
            <Badge variant="secondary" className="shrink-0">
              {PART_LABELS[resource.part]}
            </Badge>
          </div>
          {(resolvedUrl || resource.url) && (
            <Button
              variant="outline"
              size="sm"
              render={
                <a
                  href={resolvedUrl ?? resource.url}
                  target="_blank"
                  rel="noreferrer"
                  download={`${resource.name}.pdf`}
                />
              }
            >
              <Download data-icon="inline-start" />
              Download
            </Button>
          )}
        </DialogHeader>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-1.5">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={pageNumber <= 1 || loading}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft data-icon="inline-start" />
              Prev
            </Button>
            <span className="px-2 text-xs tabular-nums text-muted-foreground">
              Page {numPages > 0 ? pageNumber : 0} of {numPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={pageNumber >= numPages || loading}
              onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
            >
              Next
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={scale <= 0.5}
              onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.25).toFixed(2))))}
              aria-label="Zoom out"
            >
              <ZoomOut />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={scale >= 3}
              onClick={() => setScale((s) => Math.min(3, Number((s + 0.25).toFixed(2))))}
              aria-label="Zoom in"
            >
              <ZoomIn />
            </Button>
          </div>
        </div>

        {/* Scrollable PDF Canvas */}
        <div className="flex-1 overflow-auto rounded-lg border bg-muted/20 p-4">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <Skeleton className="h-96 w-full max-w-lg" />
              <span className="text-xs text-muted-foreground">
                Loading PDF viewer...
              </span>
            </div>
          ) : error ? (
            <div className="flex h-full items-center justify-center text-sm text-destructive">
              {error}
            </div>
          ) : (
            <div className="flex min-h-full justify-center">
              <canvas ref={canvasRef} className="rounded bg-white shadow-sm" />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
