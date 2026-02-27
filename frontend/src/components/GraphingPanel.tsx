import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Plus, Trash2, ZoomIn, ZoomOut, RotateCcw, Save } from 'lucide-react';
import { useSaveGraphedEquation } from '../hooks/useQueries';
import { toast } from 'sonner';

export interface GraphingPanelHandle {
  loadEquation: (eq: string) => void;
}

interface PlottedEquation {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
}

// Blue/yellow palette for graph curves
const CURVE_COLORS = [
  '#f5c518', // yellow
  '#4a90e2', // blue
  '#f0a500', // amber
  '#6ab0f5', // light blue
  '#e8d44d', // gold
  '#2563eb', // deep blue
  '#fbbf24', // warm yellow
  '#93c5fd', // pale blue
];

function parseExpression(expr: string, x: number): number {
  let processed = expr
    .replace(/π/g, String(Math.PI))
    .replace(/\be\b/g, String(Math.E))
    .replace(/\bx\b/g, `(${x})`);

  processed = processed
    .replace(/\bsin\(/g, 'Math.sin(')
    .replace(/\bcos\(/g, 'Math.cos(')
    .replace(/\btan\(/g, 'Math.tan(')
    .replace(/\basin\(/g, 'Math.asin(')
    .replace(/\bacos\(/g, 'Math.acos(')
    .replace(/\batan\(/g, 'Math.atan(')
    .replace(/\bsqrt\(/g, 'Math.sqrt(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\blog\(/g, 'Math.log10(');

  processed = processed.replace(/(\([^)]+\)|[\d.]+)\^([\d.]+)/g, (_, base, exp) => {
    return `Math.pow(${base},${exp})`;
  });

  // eslint-disable-next-line no-new-func
  const result = new Function(`"use strict"; return (${processed})`)();
  return result;
}

function drawGraph(
  canvas: HTMLCanvasElement,
  equations: PlottedEquation[],
  viewX: number,
  viewY: number,
  scale: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;

  // Background: deep navy blue
  ctx.fillStyle = '#0d1433';
  ctx.fillRect(0, 0, W, H);

  const toCanvasX = (x: number) => (x - viewX) * scale + W / 2;
  const toCanvasY = (y: number) => H / 2 - (y - viewY) * scale;

  // Grid lines
  const gridStep = getGridStep(scale);
  const startX = Math.floor((viewX - W / (2 * scale)) / gridStep) * gridStep;
  const endX = Math.ceil((viewX + W / (2 * scale)) / gridStep) * gridStep;
  const startY = Math.floor((viewY - H / (2 * scale)) / gridStep) * gridStep;
  const endY = Math.ceil((viewY + H / (2 * scale)) / gridStep) * gridStep;

  // Minor grid
  ctx.strokeStyle = '#1a2a5e';
  ctx.lineWidth = 0.5;
  for (let gx = startX; gx <= endX; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(toCanvasX(gx), 0);
    ctx.lineTo(toCanvasX(gx), H);
    ctx.stroke();
  }
  for (let gy = startY; gy <= endY; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, toCanvasY(gy));
    ctx.lineTo(W, toCanvasY(gy));
    ctx.stroke();
  }

  // Major grid (every 5 steps)
  ctx.strokeStyle = '#243580';
  ctx.lineWidth = 1;
  for (let gx = startX; gx <= endX; gx += gridStep * 5) {
    ctx.beginPath();
    ctx.moveTo(toCanvasX(gx), 0);
    ctx.lineTo(toCanvasX(gx), H);
    ctx.stroke();
  }
  for (let gy = startY; gy <= endY; gy += gridStep * 5) {
    ctx.beginPath();
    ctx.moveTo(0, toCanvasY(gy));
    ctx.lineTo(W, toCanvasY(gy));
    ctx.stroke();
  }

  // Axes
  const axisX = toCanvasX(0);
  const axisY = toCanvasY(0);

  // Y axis
  ctx.strokeStyle = '#4a90e2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(axisX, 0);
  ctx.lineTo(axisX, H);
  ctx.stroke();

  // X axis
  ctx.strokeStyle = '#f5c518';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, axisY);
  ctx.lineTo(W, axisY);
  ctx.stroke();

  // Axis labels
  ctx.fillStyle = '#8ab4f8';
  ctx.font = '10px Share Tech Mono, monospace';
  ctx.textAlign = 'center';

  for (let gx = startX; gx <= endX; gx += gridStep * 5) {
    if (Math.abs(gx) < gridStep * 0.1) continue;
    const cx = toCanvasX(gx);
    const labelY = Math.min(Math.max(axisY + 14, 14), H - 4);
    ctx.fillText(formatLabel(gx), cx, labelY);
  }

  ctx.textAlign = 'right';
  for (let gy = startY; gy <= endY; gy += gridStep * 5) {
    if (Math.abs(gy) < gridStep * 0.1) continue;
    const cy = toCanvasY(gy);
    const labelX = Math.min(Math.max(axisX - 6, 4), W - 4);
    ctx.fillText(formatLabel(gy), labelX, cy + 4);
  }

  // Origin label
  ctx.fillStyle = '#f5c518';
  ctx.textAlign = 'right';
  ctx.fillText('0', Math.min(Math.max(axisX - 4, 10), W - 10), Math.min(Math.max(axisY + 14, 14), H - 4));

  // Plot equations
  equations.forEach((eq) => {
    if (!eq.visible) return;
    ctx.strokeStyle = eq.color;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = eq.color;
    ctx.shadowBlur = 6;
    ctx.beginPath();

    let penDown = false;
    const steps = W * 2;
    for (let i = 0; i <= steps; i++) {
      const x = viewX + (i / steps - 0.5) * (W / scale);
      try {
        const y = parseExpression(eq.expression, x);
        if (!isFinite(y) || isNaN(y)) {
          penDown = false;
          continue;
        }
        const cx = toCanvasX(x);
        const cy = toCanvasY(y);
        if (!penDown) {
          ctx.moveTo(cx, cy);
          penDown = true;
        } else {
          ctx.lineTo(cx, cy);
        }
      } catch {
        penDown = false;
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
}

function getGridStep(scale: number): number {
  const raw = 50 / scale;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / magnitude;
  if (normalized < 2) return magnitude;
  if (normalized < 5) return 2 * magnitude;
  return 5 * magnitude;
}

function formatLabel(val: number): string {
  if (Math.abs(val) >= 1000) return val.toExponential(1);
  if (Number.isInteger(val)) return String(val);
  return parseFloat(val.toPrecision(3)).toString();
}

export const GraphingPanel = forwardRef<GraphingPanelHandle, object>(function GraphingPanel(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [equations, setEquations] = useState<PlottedEquation[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [viewX, setViewX] = useState(0);
  const [viewY, setViewY] = useState(0);
  const [scale, setScale] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const saveEquation = useSaveGraphedEquation();

  useImperativeHandle(ref, () => ({
    loadEquation: (eq: string) => {
      setInputValue(eq);
    }
  }));

  const redraw = useCallback(() => {
    if (!canvasRef.current) return;
    drawGraph(canvasRef.current, equations, viewX, viewY, scale);
  }, [equations, viewX, viewY, scale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      redraw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [redraw]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  const addEquation = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    const newEq: PlottedEquation = {
      id: Date.now().toString(),
      expression: trimmed,
      color: CURVE_COLORS[equations.length % CURVE_COLORS.length],
      visible: true,
    };
    setEquations(prev => [...prev, newEq]);
    setInputValue('');
  };

  const removeEquation = (id: string) => {
    setEquations(prev => prev.filter(e => e.id !== id));
  };

  const toggleEquation = (id: string) => {
    setEquations(prev => prev.map(e => e.id === id ? { ...e, visible: !e.visible } : e));
  };

  const handleSave = async (eq: PlottedEquation) => {
    try {
      await saveEquation.mutateAsync(eq.expression);
      toast.success('Equation saved to history');
    } catch {
      toast.error('Failed to save equation');
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, vx: viewX, vy: viewY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStart.current || !canvasRef.current) return;
    const dx = (e.clientX - dragStart.current.x) / scale;
    const dy = (e.clientY - dragStart.current.y) / scale;
    setViewX(dragStart.current.vx - dx);
    setViewY(dragStart.current.vy + dy);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    setScale(s => Math.max(5, Math.min(2000, s * factor)));
  };

  const zoom = (factor: number) => setScale(s => Math.max(5, Math.min(2000, s * factor)));
  const reset = () => { setViewX(0); setViewY(0); setScale(50); };

  return (
    <div className="rounded border border-[oklch(0.32_0.10_255)] bg-[oklch(0.14_0.05_255)] overflow-hidden shadow-[0_0_24px_oklch(0.88_0.20_90/0.12)]">
      {/* Input row */}
      <div className="flex gap-2 p-3 border-b border-[oklch(0.28_0.10_255)] bg-[oklch(0.12_0.04_255)]">
        <input
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addEquation()}
          placeholder="Enter equation (e.g. sin(x), x^2)"
          className="flex-1 bg-[oklch(0.18_0.06_255)] border border-[oklch(0.32_0.10_255)] rounded px-3 py-2 text-sm font-mono text-[oklch(0.93_0.03_90)] placeholder-[oklch(0.45_0.08_255)] focus:outline-none focus:border-[oklch(0.88_0.20_90/0.7)] focus:shadow-[0_0_8px_oklch(0.88_0.20_90/0.3)] transition-all"
        />
        <button
          onClick={addEquation}
          className="flex items-center gap-1.5 px-3 py-2 rounded bg-[oklch(0.82_0.20_90)] hover:bg-[oklch(0.88_0.20_90)] text-[oklch(0.12_0.05_255)] text-sm font-mono font-bold transition-all shadow-[0_0_10px_oklch(0.88_0.20_90/0.4)]"
        >
          <Plus className="w-4 h-4" />
          Plot
        </button>
      </div>

      {/* Canvas */}
      <div className="relative" style={{ height: '340px' }}>
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          style={{ cursor: isDragging ? 'grabbing' : 'crosshair' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        />

        {/* Zoom controls */}
        <div className="absolute top-2 right-2 flex flex-col gap-1">
          {[
            { icon: ZoomIn, action: () => zoom(1.3), title: 'Zoom in' },
            { icon: ZoomOut, action: () => zoom(1 / 1.3), title: 'Zoom out' },
            { icon: RotateCcw, action: reset, title: 'Reset view' },
          ].map(({ icon: Icon, action, title }) => (
            <button
              key={title}
              onClick={action}
              title={title}
              className="w-8 h-8 flex items-center justify-center rounded bg-[oklch(0.18_0.07_255/0.9)] border border-[oklch(0.35_0.12_255)] text-[oklch(0.88_0.20_90)] hover:bg-[oklch(0.25_0.10_255)] hover:border-[oklch(0.88_0.20_90/0.6)] transition-all"
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        {equations.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-[oklch(0.40_0.10_255)] font-mono text-sm">
              Enter an equation above to plot
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      {equations.length > 0 && (
        <div className="border-t border-[oklch(0.28_0.10_255)] p-2 space-y-1 bg-[oklch(0.12_0.04_255)]">
          {equations.map(eq => (
            <div
              key={eq.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded bg-[oklch(0.17_0.06_255)] border border-[oklch(0.28_0.10_255)] hover:border-[oklch(0.88_0.20_90/0.3)] transition-all"
            >
              <button
                onClick={() => toggleEquation(eq.id)}
                className="w-3 h-3 rounded-full flex-shrink-0 border-2 transition-all"
                style={{
                  backgroundColor: eq.visible ? eq.color : 'transparent',
                  borderColor: eq.color,
                  boxShadow: eq.visible ? `0 0 6px ${eq.color}80` : 'none',
                }}
                title={eq.visible ? 'Hide' : 'Show'}
              />
              <span className={`flex-1 font-mono text-xs truncate ${eq.visible ? 'text-[oklch(0.88_0.20_90)]' : 'text-[oklch(0.45_0.08_255)] line-through'}`}>
                {eq.expression}
              </span>
              <button
                onClick={() => handleSave(eq)}
                disabled={saveEquation.isPending}
                title="Save to history"
                className="p-1 text-[oklch(0.55_0.14_255)] hover:text-[oklch(0.88_0.20_90)] transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => removeEquation(eq.id)}
                title="Remove"
                className="p-1 text-[oklch(0.55_0.14_255)] hover:text-[oklch(0.65_0.22_25)] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
