"use client";

import { ChevronLeft, ChevronRight, Download, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/types/src/pdf";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;

/** Lecteur PDF : pagination et zoom identiques sur ordinateur, tablette et téléphone. */
export function PdfViewer({
  url, title, allowDownload = true, initialPage = 1,
}: { url: string; title: string; allowDownload?: boolean; initialPage?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const task = useRef<RenderTask | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const document = await pdfjs.getDocument({ url, isEvalSupported: false }).promise;
        if (!cancelled) {
          setPage((p) => Math.min(Math.max(1, p), document.numPages));
          setPdf(document);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    const render = async () => {
      setRendering(true);
      const pdfPage = await pdf.getPage(page);
      if (cancelled || !canvas.current || !frame.current) return;
      const base = pdfPage.getViewport({ scale: 1 });
      // Le zoom 100 % correspond à la largeur disponible, limitée pour rester lisible.
      const fit = Math.min(frame.current.clientWidth, 900) / base.width;
      const ratio = window.devicePixelRatio || 1;
      const viewport = pdfPage.getViewport({ scale: fit * zoom * ratio });
      const context = canvas.current.getContext("2d");
      if (!context) return;
      task.current?.cancel();
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      canvas.current.style.width = `${viewport.width / ratio}px`;
      canvas.current.style.height = `${viewport.height / ratio}px`;
      task.current = pdfPage.render({ canvasContext: context, viewport });
      try {
        await task.current.promise;
      } catch {
        return; // Rendu annulé par un changement de page.
      }
      if (!cancelled) setRendering(false);
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [pdf, page, zoom]);

  if (failed) {
    return (
      <p className="surface p-6">
        Le document n&apos;a pas pu être affiché.{" "}
        <a href={url} className="font-bold text-primary underline">Le télécharger</a>
      </p>
    );
  }

  const total = pdf?.numPages ?? 0;
  const goTo = (value: number) => setPage(Math.max(1, Math.min(total, value)));

  return (
    <div className="overflow-hidden surface">
      <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-2 border-b bg-card p-2">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Page précédente" disabled={page <= 1} onClick={() => goTo(page - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <label className="flex items-center gap-1 text-sm">
            <span className="sr-only">Numéro de page</span>
            <Input
              type="number"
              min={1}
              max={total || 1}
              value={page}
              onChange={(e) => goTo(Number(e.target.value) || 1)}
              className="h-9 w-16 text-center"
            />
            <span className="whitespace-nowrap text-muted-foreground">/ {total || "…"}</span>
          </label>
          <Button variant="ghost" size="icon" aria-label="Page suivante" disabled={page >= total} onClick={() => goTo(page + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Réduire" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom(Math.max(MIN_ZOOM, zoom - 0.25))}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)} %</span>
          <Button variant="ghost" size="icon" aria-label="Agrandir" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + 0.25))}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          {allowDownload && (
            <Button asChild variant="ghost" size="icon" aria-label="Télécharger le document">
              <a href={url} download><Download className="h-4 w-4" /></a>
            </Button>
          )}
        </div>
      </div>
      <div ref={frame} className="relative overflow-auto bg-muted p-2 sm:p-4">
        {rendering && <Loader2 aria-label="Chargement" className="absolute left-1/2 top-16 h-6 w-6 -translate-x-1/2 animate-spin text-primary" />}
        <canvas ref={canvas} role="img" aria-label={`${title}, page ${page}`} className="mx-auto block bg-white shadow" />
      </div>
    </div>
  );
}
