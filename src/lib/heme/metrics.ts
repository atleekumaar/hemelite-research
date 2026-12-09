import { CLASS_ORDER } from "./types";
import type { Confusion, DerivedMetrics } from "./types";

export function deriveMetrics(cm: Confusion): DerivedMetrics {
  const n = CLASS_ORDER.length;
  const precision: number[] = [];
  const recall: number[] = [];
  const f1: number[] = [];
  const support: number[] = [];
  let correct = 0;
  let total = 0;

  for (let i = 0; i < n; i++) {
    const row = cm[i] ?? [];
    const tp = row[i] ?? 0;
    const rowSum = row.reduce((a, b) => a + b, 0);
    let colSum = 0;
    for (let r = 0; r < n; r++) colSum += cm[r]?.[i] ?? 0;
    correct += tp;
    total += rowSum;
    support.push(rowSum);
    const p = colSum ? tp / colSum : 0;
    const r = rowSum ? tp / rowSum : 0;
    precision.push(p);
    recall.push(r);
    f1.push(p + r ? (2 * p * r) / (p + r) : 0);
  }

  const macro = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / n;

  return {
    accuracy: total ? correct / total : 0,
    macroF1: macro(f1),
    macroPrecision: macro(precision),
    macroRecall: macro(recall),
    precision,
    recall,
    f1,
    support,
    total,
    correct,
  };
}

export function reduction(from: number, to: number) {
  if (from <= 0) return 0;
  return (from - to) / from;
}

export function softmax(logits: number[], temperature = 1) {
  const t = Math.max(temperature, 1e-6);
  const scaled = logits.map((x) => x / t);
  const max = Math.max(...scaled);
  const exps = scaled.map((x) => Math.exp(x - max));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}
