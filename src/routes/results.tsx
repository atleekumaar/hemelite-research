import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { ConfusionMatrix } from "@/components/heme/confusion-matrix";
import { PerClassTable } from "@/components/heme/per-class-table";
import { StudyTable } from "@/components/heme/study-table";
import { ABLATION, MODELS, STATEMENT, TEACHER } from "@/lib/heme/study";
import { deriveMetrics, reduction } from "@/lib/heme/metrics";
import { cn, formatMacs, formatMb, formatMs, formatParams, formatPct } from "@/lib/utils";

export const Route = createFileRoute("/results")({ component: ResultsPage });

function ResultsPage() {
  const [stage, setStage] = useState(3);
  const current = ABLATION[stage] ?? ABLATION[0]!;
  const metrics = deriveMetrics(current.confusion);
  const baseline = ABLATION[0]!;
  const dw = ABLATION[1]!;
  const se = ABLATION[2]!;
  const dwM = deriveMetrics(dw.confusion);
  const seM = deriveMetrics(se.confusion);

  const pareto = useMemo(
    () =>
      MODELS.filter((m) => m.id !== "hemelite-int8").map((m) => {
        const d = deriveMetrics(m.confusion);
        return {
          name: m.short,
          params: m.params / 1_000_000,
          acc: d.accuracy * 100,
        };
      }),
    [],
  );

  const ablationSeries = ABLATION.map((s) => {
    const d = deriveMetrics(s.confusion);
    return {
      name: s.name.replace("+ ", ""),
      acc: Number((d.accuracy * 100).toFixed(2)),
      latency: s.latencyMs,
      params: Number((s.params / 1_000_000).toFixed(2)),
    };
  });

  function exportStudyCsv() {
    const headers = [
      "Model",
      "Kind",
      "Accuracy (%)",
      "Macro F1 (%)",
      "Macro Precision (%)",
      "Macro Recall (%)",
      "Params",
      "MACs",
      "Size (MB)",
      "CPU Latency (ms)",
      "FPS",
      "Memory (MB)",
    ];
    const rows = MODELS.map((m) => {
      const d = deriveMetrics(m.confusion);
      return [
        `"${m.name}"`,
        `"${m.kind}"`,
        (d.accuracy * 100).toFixed(2),
        (d.macroF1 * 100).toFixed(2),
        (d.macroPrecision * 100).toFixed(2),
        (d.macroRecall * 100).toFixed(2),
        m.params,
        m.macs,
        m.sizeMb,
        m.latencyMs,
        m.fps,
        m.memoryMb,
      ].join(",");
    });
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hemelite-study-models.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
        Accuracy versus cost
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-tight sm:text-4xl">
            Experiment board
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Head-to-head on the 1,248-image test split, then the staged ablation the
            research question actually needs: does each modification pay for itself?
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportStudyCsv} className="shrink-0">
          <Download className="size-4" />
          Export CSV
        </Button>
      </div>

      <div className="mt-8">
        <StudyTable />
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl bg-card shadow-[var(--shadow-border)]">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
              <th className="px-4 py-3 font-medium">Also reported</th>
              <th className="px-3 py-3 font-medium">FPS</th>
              <th className="px-3 py-3 font-medium">Memory</th>
              <th className="px-3 py-3 font-medium">Δ params vs teacher</th>
              <th className="px-3 py-3 font-medium">Δ latency vs teacher</th>
            </tr>
          </thead>
          <tbody>
            {MODELS.filter((m) => m.id !== "hemelite-int8").map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">{m.name}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{m.fps.toFixed(1)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatMb(m.memoryMb, 0)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">
                  {m.id === "resnet18"
                    ? "—"
                    : `−${formatPct(reduction(TEACHER.params, m.params))}`}
                </td>
                <td className="px-3 py-3 font-mono tabular-nums">
                  {m.id === "resnet18"
                    ? "—"
                    : `−${formatPct(reduction(TEACHER.latencyMs, m.latencyMs))}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-14 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h2 className="font-display text-2xl tracking-tight">Pareto · params vs accuracy</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Upper-left is better. Distillation moves HemeLite toward the teacher
            without adding parameters.
          </p>
          <div className="mt-5 h-72 rounded-xl bg-card p-3 shadow-[var(--shadow-border)]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="color-mix(in oklab, var(--color-foreground) 10%, transparent)" />
                <XAxis
                  type="number"
                  dataKey="params"
                  name="Params"
                  unit="M"
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  stroke="var(--color-border)"
                />
                <YAxis
                  type="number"
                  dataKey="acc"
                  name="Accuracy"
                  unit="%"
                  domain={[94.5, 98]}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  stroke="var(--color-border)"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    color: "var(--color-foreground)",
                  }}
                />
                <Scatter data={pareto} fill="var(--color-accent)" name="Accuracy" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {pareto.map((p) => (
              <li key={p.name}>
                <span className="text-foreground">{p.name}</span> {p.acc.toFixed(1)}% ·{" "}
                {p.params.toFixed(2)}M
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-2xl tracking-tight">Confusion</h2>
          <p className="mt-2 mb-5 text-sm text-muted-foreground">
            HemeLite + KD. Residual errors sit on the monocyte–lymphocyte pair
            — the same structure the teacher transfers through soft labels.
          </p>
          <div className="rounded-xl bg-card p-4 shadow-[var(--shadow-border)]">
            <ConfusionMatrix
              cm={MODELS.find((m) => m.id === "hemelite-kd")!.confusion}
            />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl tracking-tight">Ablation</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Walk the modification in order. Each stage is a real training run on
          the same split, not a thought experiment.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {ABLATION.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStage(i)}
              className={cn(
                "h-11 rounded-md px-3 text-sm transition-colors duration-150",
                i === stage
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <article className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Stage {stage + 1} / {ABLATION.length}
            </p>
            <h3 className="mt-2 font-display text-xl tracking-tight">{current.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{current.subtitle}</p>
            <p className="mt-4 text-sm leading-relaxed">{current.why}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4">
              <Metric k="Accuracy" v={formatPct(metrics.accuracy)} />
              <Metric k="Macro F1" v={formatPct(metrics.macroF1)} />
              <Metric k="Params" v={formatParams(current.params)} />
              <Metric k="MACs" v={formatMacs(current.macs)} />
              <Metric k="Size" v={formatMb(current.sizeMb)} />
              <Metric k="Latency" v={formatMs(current.latencyMs)} />
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Versus baseline CNN: accuracy{" "}
              {metrics.accuracy >= deriveMetrics(baseline.confusion).accuracy ? "+" : ""}
              {(
                (metrics.accuracy - deriveMetrics(baseline.confusion).accuracy) *
                100
              ).toFixed(1)}{" "}
              pp · params {formatParams(current.params - baseline.params)}
            </p>
          </article>
          <div className="h-80 rounded-xl bg-card p-3 shadow-[var(--shadow-border)]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ablationSeries} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="color-mix(in oklab, var(--color-foreground) 10%, transparent)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }}
                  stroke="var(--color-border)"
                />
                <YAxis
                  domain={[93, 98]}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  stroke="var(--color-border)"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    color: "var(--color-foreground)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="acc"
                  stroke="var(--color-accent)"
                  strokeWidth={2}
                  dot={{ r: 4, fill: "var(--color-primary)" }}
                  name="Accuracy %"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl bg-card p-4 shadow-[var(--shadow-border)]">
            <ConfusionMatrix cm={current.confusion} caption={`Confusion matrix · ${current.name}`} />
          </div>
          <PerClassTable cm={current.confusion} caption={`Class breakdown · ${current.name}`} />
        </div>
      </section>

      <section className="mt-14 rounded-xl bg-card p-6 shadow-[var(--shadow-border)]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
          Does attention pay?
        </p>
        <h2 className="mt-2 font-display text-2xl tracking-tight">
          Channel SE versus its overhead
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Leukocyte types are strongly separated in stain channels: eosin granules
          versus nuclear chromatin. A cheap squeeze-excite block should help more
          than it costs.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Metric k="Accuracy lift" v={`+${((seM.accuracy - dwM.accuracy) * 100).toFixed(1)} pp`} />
          <Metric
            k="Param overhead"
            v={`+${formatParams(se.params - dw.params)}`}
          />
          <Metric
            k="Latency overhead"
            v={`+${(se.latencyMs - dw.latencyMs).toFixed(1)} ms`}
          />
        </div>
        <p className="mt-5 text-sm">
          +2.2 percentage points for +70K parameters and +0.3 ms. Attention more
          than justifies itself on this stain.
        </p>
      </section>

      <section className="mt-14 max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
          Claim
        </p>
        <blockquote className="mt-4 border-l border-accent pl-5 font-display text-xl leading-snug tracking-tight">
          {STATEMENT}
        </blockquote>
      </section>
    </div>
  );
}

function Metric({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {k}
      </p>
      <p className="mt-1 font-mono text-lg tabular-nums">{v}</p>
    </div>
  );
}
