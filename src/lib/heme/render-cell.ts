import type { CellClass } from "./types";
import { mulberry32 } from "./rng";

const SIZE = 360;

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r} ${g} ${b})`;
}

function disk(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  inner: string,
  outer: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry));
  g.addColorStop(0, inner);
  g.addColorStop(0.55, outer);
  g.addColorStop(1, "rgba(180,90,90,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRbc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rng: () => number,
) {
  const rot = rng() * Math.PI;
  const ry = r * (0.82 + rng() * 0.2);
  disk(ctx, x, y, r, ry, rot, "rgba(246,210,205,0.95)", "rgba(196,88,96,0.92)");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "rgba(252,232,226,0.55)";
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.38, ry * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function chromatin(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  count: number,
  spread: number,
) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * spread;
    ctx.fillStyle = rng() > 0.5 ? "rgba(20,8,28,0.35)" : "rgba(90,50,110,0.28)";
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * d,
      Math.sin(a) * d,
      1.2 + rng() * 2.4,
      1 + rng() * 1.8,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function nucleusLobe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  rng: () => number,
  fill = "#3a1848",
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 2, 0, 0, Math.max(rx, ry));
  g.addColorStop(0, shade(fill, 28));
  g.addColorStop(1, fill);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  chromatin(ctx, rng, 28, Math.min(rx, ry) * 0.7);
  ctx.restore();
}

function clipCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  cytoInner: string,
  cytoOuter: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
  g.addColorStop(0, cytoInner);
  g.addColorStop(1, cytoOuter);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  return () => ctx.restore();
}

function drawEos(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rng: () => number,
) {
  const r = 46 + rng() * 6;
  const done = clipCell(ctx, x, y, r, "#f0c4a8", "#c45a38");
  const granules = 70 + Math.floor(rng() * 24);
  for (let i = 0; i < granules; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * (r * 0.82);
    const gx = x + Math.cos(a) * d;
    const gy = y + Math.sin(a) * d;
    const gr = 2.2 + rng() * 2.4;
    const g = ctx.createRadialGradient(gx - 0.6, gy - 0.6, 0.2, gx, gy, gr);
    g.addColorStop(0, "#f08a4a");
    g.addColorStop(1, "#b83218");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }
  nucleusLobe(ctx, x - 12, y - 4, 14, 16, -0.4, rng);
  nucleusLobe(ctx, x + 13, y + 5, 13, 15, 0.35, rng);
  done();
}

function drawLym(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rng: () => number,
) {
  const r = 32 + rng() * 5;
  const done = clipCell(ctx, x, y, r, "#9ec3d8", "#6a90ae");
  nucleusLobe(ctx, x + 1, y, r * 0.78, r * 0.76, rng() * 0.2, rng, "#2c1238");
  done();
}

function drawMon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rng: () => number,
) {
  const r = 58 + rng() * 8;
  const done = clipCell(ctx, x, y, r, "#c5d0d4", "#8aa0aa");
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(x + (rng() - 0.5) * r, y + (rng() - 0.5) * r, 3 + rng() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x - 6, y + 2);
  ctx.rotate(-0.5);
  nucleusLobe(ctx, 0, 0, 28, 16, 0, rng, "#4a2a5c");
  nucleusLobe(ctx, 18, 8, 18, 14, 0.8, rng, "#4a2a5c");
  ctx.restore();
  done();
}

function drawNeu(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rng: () => number,
) {
  const r = 44 + rng() * 6;
  const done = clipCell(ctx, x, y, r, "#f0d0d2", "#d4a8ac");
  const lobes = 3 + Math.floor(rng() * 3);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + rng() * 0.25;
    const d = 11 + rng() * 5;
    pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
  }
  ctx.strokeStyle = "#3a1848";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();
  for (const p of pts) {
    nucleusLobe(ctx, p.x, p.y, 9 + rng() * 3, 11 + rng() * 3, rng() * Math.PI, rng);
  }
  done();
}

function speckle(ctx: CanvasRenderingContext2D, rng: () => number) {
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  for (let i = 0; i < d.length; i += 16) {
    const n = (rng() - 0.5) * 10;
    d[i] = Math.max(0, Math.min(255, (d[i] ?? 0) + n));
    d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] ?? 0) + n));
    d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] ?? 0) + n));
  }
  ctx.putImageData(img, 0, 0);
}

export function renderSyntheticCell(cls: CellClass, seed: number, crowded = false): string {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const rng = mulberry32(seed);

  const field = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 20, SIZE / 2, SIZE / 2, SIZE * 0.7);
  field.addColorStop(0, "#efd2cc");
  field.addColorStop(1, "#c49a96");
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const cx = SIZE / 2 + (crowded ? (rng() - 0.5) * 50 : (rng() - 0.5) * 12);
  const cy = SIZE / 2 + (crowded ? (rng() - 0.5) * 50 : (rng() - 0.5) * 12);

  const nRbc = crowded ? 42 : 28;
  for (let i = 0; i < nRbc; i++) {
    const x = rng() * SIZE;
    const y = rng() * SIZE;
    const dist = Math.hypot(x - cx, y - cy);
    if (!crowded && dist < 70) continue;
    drawRbc(ctx, x, y, 13 + rng() * 7, rng);
  }

  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = "rgba(90,40,110,0.55)";
    ctx.beginPath();
    ctx.arc(rng() * SIZE, rng() * SIZE, 1.5 + rng() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (cls === "eos") drawEos(ctx, cx, cy, rng);
  else if (cls === "lym") drawLym(ctx, cx, cy, rng);
  else if (cls === "mon") drawMon(ctx, cx, cy, rng);
  else drawNeu(ctx, cx, cy, rng);

  speckle(ctx, rng);
  return canvas.toDataURL("image/png");
}
