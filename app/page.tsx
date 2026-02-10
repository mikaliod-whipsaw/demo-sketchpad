"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_COLOR = "#111827";
const DEFAULT_SIZE = 6;
const MAX_HISTORY = 20;

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [color, setColor] = useState(DEFAULT_COLOR);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const setupCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctxRef.current = ctx;
      redrawFromHistory();
    };

    setupCanvas();
    const resizeObserver = new ResizeObserver(() => setupCanvas());
    resizeObserver.observe(wrap);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
  }, [color, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handlePointerDown = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      isDrawingRef.current = true;
      lastPointRef.current = { x, y };

      pushHistory();

      const ctx = ctxRef.current;
      if (!ctx) return;
      if (tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = color;
      }

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDrawingRef.current) return;
      const ctx = ctxRef.current;
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const last = lastPointRef.current;
      if (!last) return;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      lastPointRef.current = { x, y };
    };

    const endDrawing = () => {
      isDrawingRef.current = false;
      lastPointRef.current = null;
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", endDrawing);
    canvas.addEventListener("pointerleave", endDrawing);

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", endDrawing);
      canvas.removeEventListener("pointerleave", endDrawing);
    };
  }, [color, tool]);

  const pushHistory = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const snapshot = ctx.getImageData(0, 0, Math.floor(rect.width), Math.floor(rect.height));
    const history = historyRef.current;
    history.push(snapshot);
    if (history.length > MAX_HISTORY) history.shift();
  };

  const redrawFromHistory = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    const history = historyRef.current;
    if (history.length === 0) return;
    const last = history[history.length - 1];
    ctx.putImageData(last, 0, 0);
  };

  const handleClear = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    historyRef.current = [];
  };

  const handleUndo = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const history = historyRef.current;
    history.pop();
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    if (history.length > 0) {
      ctx.putImageData(history[history.length - 1], 0, 0);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "sketch.png";
    link.click();
  };

  return (
    <main className="page">
      <section className="header">
        <div>
          <p className="eyebrow">Next.js Sketch Pad</p>
          <h1>Draw fast, erase faster.</h1>
          <p className="sub">
            A tactile canvas for quick ideas. Use pen or eraser, tweak the
            stroke, and export a PNG when you are done.
          </p>
        </div>
      </section>

      <section className="workspace">
        <div className="panel">
          <div className="panel-block">
            <p className="panel-title">Tool</p>
            <div className="segmented">
              <button
                className={tool === "pen" ? "active" : ""}
                onClick={() => setTool("pen")}
              >
                Pen
              </button>
              <button
                className={tool === "eraser" ? "active" : ""}
                onClick={() => setTool("eraser")}
              >
                Eraser
              </button>
            </div>
          </div>

          <div className="panel-block">
            <p className="panel-title">Color</p>
            <div className="color-row">
              <input
                aria-label="Pick a color"
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
              <span className="color-preview" style={{ background: color }} />
            </div>
          </div>

          <div className="panel-block">
            <p className="panel-title">Stroke</p>
            <input
              aria-label="Stroke size"
              type="range"
              min={1}
              max={32}
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
            />
            <div className="range-label">
              <span>Fine</span>
              <span>{size}px</span>
              <span>Bold</span>
            </div>
          </div>

          <div className="panel-block actions">
            <button className="ghost" onClick={handleUndo}>
              Undo
            </button>
            <button className="ghost" onClick={handleClear}>
              Clear
            </button>
            <button className="primary" onClick={handleSave}>
              Save PNG
            </button>
          </div>

          <div className="panel-note">
            Tip: Use a stylus or trackpad for smoother strokes.
          </div>
        </div>

        <div className="canvas-wrap" ref={wrapRef}>
          <canvas ref={canvasRef} className="canvas" />
        </div>
      </section>
    </main>
  );
}
