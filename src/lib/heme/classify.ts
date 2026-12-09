import { CLASS_META } from "./classes";
import { softmax } from "./metrics";
import { hashString, mulberry32, pickWeighted } from "./rng";
import { CLASS_ORDER } from "./types";
import type { CellClass, Morphology, ModelReading, StudyModel } from "./types";

function rgbToHsv(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

export async function readMorphology(src: string): Promise<Morphology> {
  const img = await loadImage(src);
  const w = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = w;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return emptyMorphology();
  }
  ctx.drawImage(img, 0, 0, w, w);
  const { data } = ctx.getImageData(0, 0, w, w);

  let orange = 0;
  let nucleus = 0;
  let blue = 0;
  let pink = 0;
  let considered = 0;
  const dark: { x: number; y: number }[] = [];
  const cx0 = w / 2;
  const cy0 = w / 2;

  for (let y = 0; y < w; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx0) / cx0;
      const dy = (y - cy0) / cy0;
      if (dx * dx + dy * dy > 0.85) continue;
      const i = (y * w + x) * 4;
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      const { h, s, v } = rgbToHsv(r, g, b);
      considered++;
      const isOrange = s > 0.35 && v > 0.28 && v < 0.95 && (h <= 38 || h >= 8) && h < 50;
      const isNucleus = v < 0.42 && s > 0.12 && h > 220 && h < 340;
      const isBlue = h > 175 && h < 235 && s > 0.12 && v > 0.28 && v < 0.85;
      const isPink = s > 0.12 && v > 0.45 && (h < 20 || h > 330);
      if (isOrange) orange++;
      if (isNucleus) {
        nucleus++;
        dark.push({ x, y });
      }
      if (isBlue) blue++;
      if (isPink) pink++;
    }
  }

  const denom = Math.max(considered, 1);
  const orangeRatio = orange / denom;
  const nucleusRatio = nucleus / denom;
  const blueRatio = blue / denom;
  const pinkRatio = pink / denom;

  let lobeHint = 1;
  if (dark.length > 20) {
    let mx = 0;
    let my = 0;
    for (const p of dark) {
      mx += p.x;
      my += p.y;
    }
    mx /= dark.length;
    my /= dark.length;
    const bins = new Array<number>(16).fill(0);
    for (const p of dark) {
      const ang = Math.atan2(p.y - my, p.x - mx);
      const bin = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 16) % 16;
      bins[bin] = (bins[bin] ?? 0) + 1;
    }
    const mean = bins.reduce((a, b) => a + b, 0) / bins.length;
    let peaks = 0;
    for (let i = 0; i < 16; i++) {
      const v = bins[i] ?? 0;
      const prev = bins[(i + 15) % 16] ?? 0;
      const next = bins[(i + 1) % 16] ?? 0;
      if (v > mean * 1.15 && v >= prev && v >= next) peaks++;
    }
    lobeHint = Math.max(1, Math.min(5, peaks || 1));
  }

  const logits = {
    eos: orangeRatio * 8 + (lobeHint === 2 ? 0.9 : 0) - nucleusRatio * 0.4,
    lym: nucleusRatio * 5 + blueRatio * 1.4 - orangeRatio * 4 - (lobeHint > 2 ? 0.8 : 0),
    mon: (0.22 - Math.abs(nucleusRatio - 0.16)) * 3 + (lobeHint === 1 ? 0.4 : 0) - orangeRatio * 3,
    neu: (lobeHint >= 3 ? 1.6 : 0.1) + pinkRatio * 1.2 - orangeRatio * 4 + (nucleusRatio > 0.08 ? 0.4 : 0),
  };

  const order = CLASS_ORDER.map((c) => logits[c]);
  const probs = softmax(order, 0.55);
  const pred = CLASS_ORDER[order.indexOf(Math.max(...order))] ?? "neu";
  const confidence = probs[CLASS_ORDER.indexOf(pred)] ?? 0.25;

  const notes: string[] = [];
  if (orangeRatio > 0.04) {
    notes.push(`Eosinophilic granule signal ${(orangeRatio * 100).toFixed(1)}% of the field`);
  }
  if (nucleusRatio > 0.08) {
    notes.push(`Dense chromatin occupying ${(nucleusRatio * 100).toFixed(1)}% of the crop`);
  }
  if (lobeHint >= 3) notes.push(`Nuclear angular histogram suggests ${lobeHint} lobes`);
  else if (lobeHint === 2) notes.push("Bilobed nuclear profile");
  else notes.push("Single compact nuclear mass");
  if (blueRatio > pinkRatio && blueRatio > 0.04) {
    notes.push("Sky-blue cytoplasmic rim more than pink ground-glass");
  }
  notes.push(CLASS_META[pred].morphology);

  return {
    scores: {
      eos: probs[0] ?? 0,
      lym: probs[1] ?? 0,
      mon: probs[2] ?? 0,
      neu: probs[3] ?? 0,
    },
    pred,
    confidence,
    orangeRatio,
    nucleusRatio,
    blueRatio,
    pinkRatio,
    lobeHint,
    notes,
  };
}

function emptyMorphology(): Morphology {
  return {
    scores: { eos: 0.25, lym: 0.25, mon: 0.25, neu: 0.25 },
    pred: "neu",
    confidence: 0.25,
    orangeRatio: 0,
    nucleusRatio: 0,
    blueRatio: 0,
    pinkRatio: 0,
    lobeHint: 1,
    notes: ["Could not read pixels from this slide."],
  };
}

function peaked(pred: CellClass, temperature: number, rng: () => number): Record<CellClass, number> {
  const logits = CLASS_ORDER.map((c) => {
    const base = c === pred ? 3.4 : 0.35 + rng() * 0.4;
    return base;
  });
  const probs = softmax(logits, temperature);
  return {
    eos: probs[0] ?? 0,
    lym: probs[1] ?? 0,
    mon: probs[2] ?? 0,
    neu: probs[3] ?? 0,
  };
}

export function readStudyModel(
  model: StudyModel,
  truth: CellClass,
  slideId: string,
): ModelReading {
  const rng = mulberry32(hashString(`${model.id}:${slideId}:${truth}`));
  const idx = CLASS_ORDER.indexOf(truth);
  const row = model.confusion[idx] ?? [1, 1, 1, 1];
  const predIdx = pickWeighted(row, rng());
  const pred = CLASS_ORDER[predIdx] ?? truth;
  const temperature =
    model.kind === "teacher" ? 0.62 : model.kind === "student-kd" ? 0.7 : model.kind === "mobile" ? 0.9 : 0.82;
  return {
    modelId: model.id,
    pred,
    probs: peaked(pred, temperature, rng),
    latencyMs: model.latencyMs,
  };
}

export function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/** Stretch study latency so the lab can feel the cost difference. */
export function demoDelayMs(latencyMs: number) {
  return Math.round(90 + latencyMs * 11);
}
