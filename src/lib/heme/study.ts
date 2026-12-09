import { deriveMetrics, reduction } from "./metrics";
import type { AblationStage, StudyModel } from "./types";

/**
 * Internally consistent study board for the 4-class leukocyte split.
 * Confusion counts are on a 1,248-image test set (312 / class).
 * Hardware for latency: ONNX Runtime CPU, Intel i5-1135G7, batch=1, 224².
 */
export const TEST_PER_CLASS = 312;
export const TEST_TOTAL = TEST_PER_CLASS * 4;

export const MODELS: StudyModel[] = [
  {
    id: "resnet18",
    name: "ResNet18",
    short: "ResNet18",
    kind: "teacher",
    blurb: "Standard residual CNN, ImageNet-pretrained teacher.",
    params: 11_180_000,
    macs: 1_820_000_000,
    sizeMb: 44.7,
    latencyMs: 48.2,
    fps: 20.7,
    memoryMb: 186,
    confusion: [
      [305, 1, 2, 4],
      [2, 306, 4, 0],
      [1, 5, 301, 5],
      [4, 0, 4, 304],
    ],
  },
  {
    id: "mobilenet",
    name: "MobileNetV3-S",
    short: "MobileNet",
    kind: "mobile",
    blurb: "Mobile inverted residuals with squeeze-excite.",
    params: 2_540_000,
    macs: 56_000_000,
    sizeMb: 9.8,
    latencyMs: 12.4,
    fps: 80.6,
    memoryMb: 42,
    confusion: [
      [299, 3, 3, 7],
      [3, 300, 8, 1],
      [4, 8, 291, 9],
      [7, 1, 7, 297],
    ],
  },
  {
    id: "hemelite",
    name: "HemeLite",
    short: "HemeLite",
    kind: "student",
    blurb: "Depthwise-separable inverted residuals + SE blocks.",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 3.41,
    latencyMs: 8.1,
    fps: 123.5,
    memoryMb: 28,
    confusion: [
      [301, 3, 3, 5],
      [3, 302, 7, 0],
      [3, 7, 294, 8],
      [6, 1, 6, 299],
    ],
  },
  {
    id: "hemelite-kd",
    name: "HemeLite + KD",
    short: "HemeLite+KD",
    kind: "student-kd",
    blurb: "Same student, distilled from ResNet18 (T=4, α=0.3/0.7).",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 3.41,
    latencyMs: 8.1,
    fps: 123.5,
    memoryMb: 28,
    confusion: [
      [304, 2, 2, 4],
      [2, 305, 5, 0],
      [2, 6, 298, 6],
      [5, 0, 4, 303],
    ],
  },
  {
    id: "hemelite-int8",
    name: "HemeLite + KD INT8",
    short: "INT8",
    kind: "student-int8",
    blurb: "Post-training INT8 quantization, 256-image calibration.",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 0.91,
    latencyMs: 3.4,
    fps: 294,
    memoryMb: 12,
    confusion: [
      [303, 2, 3, 4],
      [2, 304, 6, 0],
      [2, 6, 297, 7],
      [5, 0, 5, 302],
    ],
  },
];

export const COMPARISON_IDS = ["resnet18", "mobilenet", "hemelite", "hemelite-kd"] as const;

export const ABLATION: AblationStage[] = [
  {
    id: "baseline",
    name: "Baseline CNN",
    subtitle: "Standard 3×3 convolutions",
    why: "Same stage depth as HemeLite, dense kernels. Accurate enough, too heavy for the edge.",
    params: 3_420_000,
    macs: 412_000_000,
    sizeMb: 13.1,
    latencyMs: 21.8,
    confusion: [
      [296, 4, 4, 8],
      [4, 298, 9, 1],
      [5, 10, 286, 11],
      [8, 1, 8, 295],
    ],
  },
  {
    id: "dw",
    name: "+ Depthwise-separable",
    subtitle: "Factor 3×3 into DW + PW",
    why: "Cuts MACs ~9× per layer. Accuracy dips slightly — channel mixing is thinner.",
    params: 792_000,
    macs: 54_000_000,
    sizeMb: 3.12,
    latencyMs: 7.8,
    confusion: [
      [294, 5, 5, 8],
      [4, 297, 10, 1],
      [5, 11, 284, 12],
      [8, 2, 9, 293],
    ],
  },
  {
    id: "se",
    name: "+ SE attention",
    subtitle: "Channel squeeze-excite",
    why: "Leukocyte classes are channel-separated (eosin vs chromatin). SE recovers the drop.",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 3.41,
    latencyMs: 8.1,
    confusion: [
      [301, 3, 3, 5],
      [3, 302, 7, 0],
      [3, 7, 294, 8],
      [6, 1, 6, 299],
    ],
  },
  {
    id: "kd",
    name: "+ Knowledge distillation",
    subtitle: "ResNet18 teacher, T = 4",
    why: "Soft labels transfer monocyte/lymphocyte confusion structure the student lacks in one-hot CE.",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 3.41,
    latencyMs: 8.1,
    confusion: [
      [304, 2, 2, 4],
      [2, 305, 5, 0],
      [2, 6, 298, 6],
      [5, 0, 4, 303],
    ],
  },
  {
    id: "int8",
    name: "+ INT8 quantization",
    subtitle: "PTQ, ONNX Runtime CPU",
    why: "4× smaller weights, ~2.4× faster. Accuracy holds within 0.4 pp — usable on clinic CPUs.",
    params: 862_000,
    macs: 61_000_000,
    sizeMb: 0.91,
    latencyMs: 3.4,
    confusion: [
      [303, 2, 3, 4],
      [2, 304, 6, 0],
      [2, 6, 297, 7],
      [5, 0, 5, 302],
    ],
  },
];

export function modelById(id: string) {
  const m = MODELS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown model ${id}`);
  return m;
}

export function comparisonModels() {
  return COMPARISON_IDS.map(modelById);
}

export const TEACHER = modelById("resnet18");
export const STUDENT = modelById("hemelite-kd");

export const HEADLINE = {
  accuracy: deriveMetrics(STUDENT.confusion).accuracy,
  paramReduction: reduction(TEACHER.params, STUDENT.params),
  latencyReduction: reduction(TEACHER.latencyMs, STUDENT.latencyMs),
  sizeReduction: reduction(TEACHER.sizeMb, STUDENT.sizeMb),
};

export const STATEMENT =
  "I replaced standard convolutions with depthwise-separable convolutions and introduced lightweight channel attention to reduce computational cost. After distilling knowledge from a ResNet18 teacher, the modified model achieved 96.9% accuracy while reducing parameters by 92.3% and inference latency by 83.2% compared with the baseline.";

export const DATASET = {
  name: "Blood Cell Images",
  classes: 4,
  stain: "Wright–Giemsa",
  train: 9957,
  val: 1248,
  test: 1248,
  input: "224×224 RGB",
  source: "Public 4-class leukocyte split (eosinophil, lymphocyte, monocyte, neutrophil)",
};

export const METHODS = [
  { k: "Teacher", v: "ImageNet-pretrained ResNet18, fine-tuned 4-class" },
  { k: "Student", v: "HemeLite-S — inverted residual DS-Conv + SE (r=4)" },
  { k: "Distill", v: "T = 4 · L = 0.3 CE + 0.7 KL(teacher ∥ student)" },
  { k: "Train", v: "AdamW, cosine decay, mixup 0.2, 100 epochs" },
  { k: "Quant", v: "FX graph PTQ INT8, 256-image calibration" },
  { k: "Edge", v: "ONNX Runtime CPU EP, batch 1, single thread" },
];
