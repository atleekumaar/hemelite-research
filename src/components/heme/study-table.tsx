import { comparisonModels } from "@/lib/heme/study";
import { deriveMetrics } from "@/lib/heme/metrics";
import { cn, formatMacs, formatMb, formatMs, formatParams, formatPct } from "@/lib/utils";

export function StudyTable({ highlightId = "hemelite-kd" }: { highlightId?: string }) {
  const rows = comparisonModels().map((m) => ({ m, d: deriveMetrics(m.confusion) }));

  return (
    <div className="overflow-x-auto rounded-xl bg-card shadow-[var(--shadow-border)]">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <th className="px-4 py-3 font-medium">Model</th>
            <th className="px-3 py-3 font-medium">Accuracy</th>
            <th className="px-3 py-3 font-medium">Macro F1</th>
            <th className="px-3 py-3 font-medium">Params</th>
            <th className="px-3 py-3 font-medium">MACs</th>
            <th className="px-3 py-3 font-medium">Size</th>
            <th className="px-3 py-3 font-medium">CPU latency</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ m, d }) => {
            const on = m.id === highlightId;
            return (
              <tr
                key={m.id}
                className={cn(
                  "border-b border-border last:border-0",
                  on && "bg-muted/60",
                )}
              >
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatPct(d.accuracy)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatPct(d.macroF1)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatParams(m.params)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatMacs(m.macs)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatMb(m.sizeMb)}</td>
                <td className="px-3 py-3 font-mono tabular-nums">{formatMs(m.latencyMs)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
