import { useState } from "react";
import { CLASS_ORDER } from "@/lib/heme/types";
import { CLASS_META } from "@/lib/heme/classes";
import type { Confusion } from "@/lib/heme/types";
import { cn } from "@/lib/utils";

export function ConfusionMatrix({
  cm,
  caption,
}: {
  cm: Confusion;
  caption?: string;
}) {
  const [selected, setSelected] = useState<{
    row: number;
    col: number;
  } | null>(null);

  function handleClick(row: number, col: number) {
    setSelected((prev) =>
      prev && prev.row === row && prev.col === col ? null : { row, col },
    );
  }

  const sel = selected;
  const selRowArr = sel ? (cm[sel.row] ?? []) : [];
  const selValue = sel ? (selRowArr[sel.col] ?? 0) : 0;
  const selRowSum = selRowArr.reduce((a, b) => a + b, 0) || 1;
  const selPct = ((selValue / selRowSum) * 100).toFixed(1);
  const selDiag = sel ? sel.row === sel.col : false;

  return (
    <div>
      {caption ? (
        <p className="mb-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {caption}
        </p>
      ) : null}
      <div className="grid grid-cols-[auto_repeat(4,minmax(0,1fr))] gap-1 text-center text-xs">
        <div />
        {CLASS_ORDER.map((c) => (
          <div key={`h-${c}`} className="pb-1 font-mono text-muted-foreground">
            {CLASS_META[c].short}
          </div>
        ))}
        {CLASS_ORDER.map((rowCls, i) => (
          <div key={rowCls} className="contents">
            <div className="flex items-center pr-2 font-mono text-muted-foreground">
              {CLASS_META[rowCls].short}
            </div>
            {CLASS_ORDER.map((colCls, j) => {
              const row = cm[i] ?? [];
              const v = row[j] ?? 0;
              const sum = row.reduce((a, b) => a + b, 0) || 1;
              const pct = v / sum;
              const diag = i === j;
              const isSelected = sel?.row === i && sel?.col === j;
              return (
                <button
                  key={`${rowCls}-${colCls}`}
                  type="button"
                  onClick={() => handleClick(i, j)}
                  className={cn(
                    "rounded-sm px-1 py-3 font-mono tabular-nums transition-shadow duration-150",
                    diag ? "text-foreground" : "text-muted-foreground",
                    isSelected && "ring-2 ring-ring",
                  )}
                  style={{
                    background: `color-mix(in oklab, var(--color-foreground) ${Math.round(pct * 28)}%, var(--color-muted))`,
                  }}
                  title={`${CLASS_META[rowCls].name} → ${CLASS_META[colCls].name}: ${v}`}
                >
                  {v}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {sel ? (
        <div className="mt-3 rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">
            {CLASS_META[CLASS_ORDER[sel.row]!].name} →{" "}
            {CLASS_META[CLASS_ORDER[sel.col]!].name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {selDiag ? (
              <>
                <span className="font-mono text-foreground">{selValue}</span>{" "}
                correctly classified out of {selRowSum} ({selPct}% recall)
              </>
            ) : (
              <>
                <span className="font-mono text-foreground">{selValue}</span>{" "}
                misclassified as{" "}
                {CLASS_META[CLASS_ORDER[sel.col]!].name} out of {selRowSum}{" "}
                {CLASS_META[CLASS_ORDER[sel.row]!].name} samples ({selPct}%)
              </>
            )}
          </p>
        </div>
      ) : null}

      <p className="mt-2 text-[11px] text-muted-foreground">
        Rows are ground truth, columns are predictions. Test n = 312 / class.
        {!sel && (
          <span className="ml-1 italic">Click a cell for details.</span>
        )}
      </p>
    </div>
  );
}
