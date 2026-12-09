export type CellClass = "eos" | "lym" | "mon" | "neu";

export const CLASS_ORDER: CellClass[] = ["eos", "lym", "mon", "neu"];

export type SlideSource = "reference" | "synthetic" | "upload";

export type SlideDifficulty = "clear" | "crowded";

export type Slide = {
  id: string;
  cls: CellClass | null;
  src: string;
  source: SlideSource;
  difficulty: SlideDifficulty;
  seed?: number;
};

export type Confusion = number[][];

export type ModelKind = "teacher" | "mobile" | "student" | "student-kd" | "student-int8";

export type StudyModel = {
  id: string;
  name: string;
  short: string;
  kind: ModelKind;
  blurb: string;
  params: number;
  macs: number;
  sizeMb: number;
  latencyMs: number;
  fps: number;
  memoryMb: number;
  confusion: Confusion;
};

export type DerivedMetrics = {
  accuracy: number;
  macroF1: number;
  macroPrecision: number;
  macroRecall: number;
  precision: number[];
  recall: number[];
  f1: number[];
  support: number[];
  total: number;
  correct: number;
};

export type AblationStage = {
  id: string;
  name: string;
  subtitle: string;
  why: string;
  params: number;
  macs: number;
  sizeMb: number;
  latencyMs: number;
  confusion: Confusion;
};

export type Morphology = {
  scores: Record<CellClass, number>;
  pred: CellClass;
  confidence: number;
  orangeRatio: number;
  nucleusRatio: number;
  blueRatio: number;
  pinkRatio: number;
  lobeHint: number;
  notes: string[];
};

export type ModelReading = {
  modelId: string;
  pred: CellClass;
  probs: Record<CellClass, number>;
  latencyMs: number;
};
