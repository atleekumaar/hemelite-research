import { ClassChip } from "@/components/heme/class-chip";
import { deriveMetrics } from "@/lib/heme/metrics";
import { CLASS_ORDER } from "@/lib/heme/types";
import type { Confusion } from "@/lib/heme/types";
import { formatPct } from "@/lib/utils";

export function PerClassTable({
  cm,
  caption,
}: {
  cm: Confusion;
  caption?: string;
}) {
  const metrics = deriveMetrics(cm);

  return (
    <div className="overflow-x-auto rounded-xl bg-card shadow-[var(--shadow-border)]">
      {caption ? (
        <div className="border-b border-border px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {caption}
          </p>
        </div>
      ) : null}
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <th className="px-4 py-3 font-medium">Cell class</th>
            <th className="px-3 py-3 font-medium">Precision</th>
            <th className="px-3 py-3 font-medium">Recall</th>
            <th className="px-3 py-3 font-medium">F1-score</th>
            <th className="px-3 py-3 font-medium">Support</th>
          </tr>
        </thead>
        <tbody>
          {CLASS_ORDER.map((cls, i) => (
            <tr key={cls} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
              <td className="px-4 py-3">
                <ClassChip cls={cls} size="sm" />
              </td>
              <td className="px-3 py-3 font-mono tabular-nums">
                {formatPct(metrics.precision[i] ?? 0)}
              </td>
              <td className="px-3 py-3 font-mono tabular-nums">
                {formatPct(metrics.recall[i] ?? 0)}
              </td>
              <td className="px-3 py-3 font-mono tabular-nums">
                {formatPct(metrics.f1[i] ?? 0)}
              </td>
              <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
                {metrics.support[i] ?? 0}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-border bg-muted/40 font-medium">
            <td className="px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Macro avg
            </td>
            <td className="px-3 py-3 font-mono tabular-nums">
              {formatPct(metrics.macroPrecision)}
            </td>
            <td className="px-3 py-3 font-mono tabular-nums">
              {formatPct(metrics.macroRecall)}
            </td>
            <td className="px-3 py-3 font-mono tabular-nums">
              {formatPct(metrics.macroF1)}
            </td>
            <td className="px-3 py-3 font-mono tabular-nums text-muted-foreground">
              {metrics.total}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
