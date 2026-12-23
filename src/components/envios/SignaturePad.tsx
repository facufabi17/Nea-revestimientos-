"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, PenTool } from "lucide-react";

// Componente propio de firma táctil en HTML5 Canvas.
// Soporta dedo en Android/iOS, stylus y mouse mediante Pointer Events,
// con touch-action: none para bloquear el desplazamiento de la pantalla mientras se firma.

interface SignaturePadProps {
  onSignatureChange: (pngBase64: string | null) => void;
  disabled?: boolean;
}

interface Point {
  x: number;
  y: number;
}

export function SignaturePad({
  onSignatureChange,
  disabled = false,
}: SignaturePadProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const strokeDistanceRef = useRef(0);
  const [hasSignature, setHasSignature] = useState(false);

  // Inicializa o limpia el canvas con fondo blanco sólido en alta resolución (HiDPI)
  const resetCanvas = useCallback(
    (notifyParent: boolean) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const cssWidth = Math.max(260, Math.floor(rect.width));
      const cssHeight = 200;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(cssWidth * dpr);
      canvas.height = Math.floor(cssHeight * dpr);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      isDrawingRef.current = false;
      lastPointRef.current = null;
      strokeDistanceRef.current = 0;
      setHasSignature(false);

      if (notifyParent) {
        onSignatureChange(null);
      }
    },
    [onSignatureChange]
  );

  useEffect(() => {
    resetCanvas(false);
  }, [resetCanvas]);

  function getPointFromEvent(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    const point = getPointFromEvent(event);
    isDrawingRef.current = true;
    lastPointRef.current = point;

    // Traza un punto inicial suave para soportar tildes o puntos en la firma
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = "#18181B";
    ctx.fill();
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled || !isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const last = lastPointRef.current;
    if (!canvas || !ctx || !last) return;

    event.preventDefault();
    const current = getPointFromEvent(event);
    const delta = Math.hypot(current.x - last.x, current.y - last.y);

    if (delta < 0.5) return;

    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(current.x, current.y);
    ctx.stroke();

    strokeDistanceRef.current += delta;
    lastPointRef.current = current;

    if (!hasSignature && strokeDistanceRef.current > 12) {
      setHasSignature(true);
    }
  }

  function finishStroke(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    if (canvas && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    // Exigimos un trazo mínimo real para evitar firmas en blanco por toque accidental
    if (canvas && strokeDistanceRef.current > 12) {
      setHasSignature(true);
      onSignatureChange(canvas.toDataURL("image/png"));
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
          <PenTool className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
          <span>Firma del cliente *</span>
        </label>
        <button
          type="button"
          onClick={() => resetCanvas(true)}
          disabled={disabled || !hasSignature}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-xs font-medium text-brand-charcoal transition-colors hover:border-brand-charcoal disabled:opacity-45"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Limpiar firma</span>
        </button>
      </div>

      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-300 bg-white shadow-inner"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="block touch-none select-none cursor-crosshair"
          style={{ touchAction: "none" }}
          aria-label="Área para firmar con el dedo"
        />

        {/* Guía visual que desaparece apenas el cliente comienza a firmar */}
        {!hasSignature && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <p className="font-display text-base font-medium text-zinc-400">
              Firmá aquí con el dedo
            </p>
            <div className="mt-6 h-px w-4/5 max-w-xs bg-zinc-200" />
          </div>
        )}
      </div>

      <p className="text-xs text-zinc-500">
        {hasSignature
          ? "Firma capturada. Podés limpiarla y volver a firmar si hace falta."
          : "Pedile al cliente que firme dentro del recuadro blanco."}
      </p>
    </div>
  );
}
