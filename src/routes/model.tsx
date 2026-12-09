import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatMacs } from "@/lib/utils";

export const Route = createFileRoute("/model")({ component: ModelPage });

const CHANNELS = [16, 32, 48, 64, 96, 128, 160] as const;
const SPATIAL = [14, 28, 56, 112] as const;

const STAGES = [
  { stage: "Stem", op: "Conv 3×3", io: "3 → 24", stride: "2", se: "—" },
  { stage: "1", op: "IR-DS", io: "24 → 32", stride: "1", se: "✓" },
  { stage: "2", op: "IR-DS", io: "32 → 48", stride: "2", se: "✓" },
  { stage: "3", op: "IR-DS", io: "48 → 64", stride: "2", se: "✓" },
  { stage: "4", op: "IR-DS", io: "64 → 96", stride: "2", se: "✓" },
  { stage: "5", op: "IR-DS", io: "96 → 160", stride: "2", se: "✓" },
  { stage: "Head", op: "1×1 + GAP + FC", io: "160 → 4", stride: "—", se: "—" },
] as const;

function ModelPage() {
  const [cin, setCin] = useState(64);
  const [cout, setCout] = useState(64);
  const [hw, setHw] = useState(56);

  const costs = useMemo(() => {
    const pixels = hw * hw;
    const std = 9 * cin * cout * pixels;
    const ds = 9 * cin * pixels + cin * cout * pixels;
    return { std, ds, ratio: std / ds };
  }, [cin, cout, hw]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
        HemeLite-S
      </p>
      <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
        Architecture
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Four modifications, each with a reason. The student is an inverted-residual
        CNN: expand, depthwise 3×3, squeeze-excite, project. The teacher is only
        present at train time.
      </p>

      <ol className="mt-10 space-y-10">
        <li className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="font-mono text-[11px] text-muted-foreground">01</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight">
              Depthwise-separable convolution
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A dense 3×3 mixes every input channel with every output channel at
              every spatial tap. Factoring it into a depthwise 3×3 (per-channel)
              plus a 1×1 pointwise mix cuts work from{" "}
              <span className="font-mono text-foreground">k² Cin Cout</span> to{" "}
              <span className="font-mono text-foreground">k² Cin + Cin Cout</span>.
            </p>
          </div>
          <div className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Cost at one layer
            </p>
            <div className="mt-4 space-y-3">
              <Picker label="Cin" value={cin} options={CHANNELS} onChange={setCin} />
              <Picker label="Cout" value={cout} options={CHANNELS} onChange={setCout} />
              <Picker label="H = W" value={hw} options={SPATIAL} onChange={setHw} />
            </div>
            <dl className="mt-6 grid grid-cols-3 gap-3">
              <Cost k="Dense 3×3" v={formatMacs(costs.std)} />
              <Cost k="DW + PW" v={formatMacs(costs.ds)} />
              <Cost k="Reduction" v={`${costs.ratio.toFixed(1)}×`} />
            </dl>
          </div>
        </li>

        <li className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="font-mono text-[11px] text-muted-foreground">02</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight">
              Squeeze-and-excitation
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Global-average-pool each channel, excite with a two-layer bottleneck
              (reduction 4), sigmoid-scale the feature maps. On Wright–Giemsa,
              eosinophilic orange and nuclear violet live on different channels —
              SE learns to boost the useful ones.
            </p>
          </div>
          <div className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Block>DW 3×3</Block>
              <Arrow />
              <Block>GAP</Block>
              <Arrow />
              <Block>FC ↓ r=4</Block>
              <Arrow />
              <Block>ReLU</Block>
              <Arrow />
              <Block>FC ↑</Block>
              <Arrow />
              <Block>σ scale</Block>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Overhead is two tiny fully-connected layers per block — tens of
              thousands of parameters, not millions. Ablation: +2.2 pp accuracy
              for +70K params and +0.3 ms.
            </p>
          </div>
        </li>

        <li className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="font-mono text-[11px] text-muted-foreground">03</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight">
              Knowledge distillation
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              The student sees the teacher’s temperature-scaled distribution, not
              just the one-hot label. That dark knowledge is mostly
              monocyte–lymphocyte similarity — the pair the lightweight net
              otherwise confuses.
            </p>
          </div>
          <div className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-muted p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Teacher
                </p>
                <p className="mt-2 font-display text-xl">ResNet18</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  11.18M · 97.4% · train only
                </p>
              </div>
              <div className="rounded-lg bg-muted p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Student
                </p>
                <p className="mt-2 font-display text-xl">HemeLite-S</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  0.86M · 95.8% → 96.9% after KD
                </p>
              </div>
            </div>
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              L = 0.3 · CE(y, student) + 0.7 · T² · KL(τ(teacher) ∥ τ(student)) · T = 4
            </p>
          </div>
        </li>

        <li className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="font-mono text-[11px] text-muted-foreground">04</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight">
              INT8 quantization
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Post-training quantization on a 256-image calibration set. Weights
              and activations go from FP32 to INT8, exported through ONNX Runtime
              for CPU / edge. Optional last mile after the architecture is already
              small.
            </p>
          </div>
          <div className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
            <div className="grid grid-cols-2 gap-4">
              <Cost k="FP32 size" v="3.41 MB" />
              <Cost k="INT8 size" v="0.91 MB" />
              <Cost k="FP32 latency" v="8.1 ms" />
              <Cost k="INT8 latency" v="3.4 ms" />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Accuracy 96.9% → 96.6%. The remaining drop is small enough to ship
              on a clinic CPU.
            </p>
          </div>
        </li>
      </ol>

      <section className="mt-14">
        <h2 className="font-display text-2xl tracking-tight">HemeLite-S stages</h2>
        <div className="mt-5 overflow-x-auto rounded-xl bg-card shadow-[var(--shadow-border)]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-3 py-3 font-medium">Operator</th>
                <th className="px-3 py-3 font-medium">In → Out</th>
                <th className="px-3 py-3 font-medium">Stride</th>
                <th className="px-3 py-3 font-medium">SE</th>
              </tr>
            </thead>
            <tbody>
              {STAGES.map((row) => (
                <tr key={row.stage} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono text-xs sm:text-sm">{row.stage}</td>
                  <td className="px-3 py-3 font-mono text-xs sm:text-sm">{row.op}</td>
                  <td className="px-3 py-3 font-mono text-xs sm:text-sm">{row.io}</td>
                  <td className="px-3 py-3 font-mono text-xs sm:text-sm">{row.stride}</td>
                  <td className="px-3 py-3 font-mono text-xs sm:text-sm">{row.se}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: readonly number[];
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-12 font-mono text-xs text-muted-foreground">{label}</span>
      {options.map((n) => (
        <Button
          key={n}
          type="button"
          size="sm"
          variant={n === value ? "default" : "subtle"}
          onClick={() => onChange(n)}
        >
          {n}
        </Button>
      ))}
    </div>
  );
}

function Cost({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {k}
      </p>
      <p className="mt-1 font-mono text-lg tabular-nums">{v}</p>
    </div>
  );
}

function Block({ children }: { children: string }) {
  return (
    <span className="rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs">
      {children}
    </span>
  );
}

function Arrow() {
  return <span className="text-muted-foreground">→</span>;
}
