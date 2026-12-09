import { CLASS_META } from "@/lib/heme/classes";
import type { CellClass } from "@/lib/heme/types";
import { cn } from "@/lib/utils";

const TONE: Record<CellClass, string> = {
  eos: "text-eos",
  lym: "text-lym",
  mon: "text-mon",
  neu: "text-neu",
};

export function ClassChip({
  cls,
  size = "md",
}: {
  cls: CellClass;
  size?: "sm" | "md";
}) {
  const meta = CLASS_META[cls];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-medium",
        size === "sm" ? "text-xs" : "text-sm",
        TONE[cls],
      )}
    >
      <span
        className={cn("size-1.5 rounded-full bg-current", size === "sm" && "size-1.5")}
        aria-hidden
      />
      {meta.name}
    </span>
  );
}
