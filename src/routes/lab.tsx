import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Play, Upload, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClassChip } from "@/components/heme/class-chip";
import { Eyepiece } from "@/components/heme/eyepiece";
import { CLASS_META, classLabel } from "@/lib/heme/classes";
import {
  demoDelayMs,
  readMorphology,
  readStudyModel,
  wait,
} from "@/lib/heme/classify";
import { REFERENCE_SLIDES } from "@/lib/heme/dataset";
import { renderSyntheticCell } from "@/lib/heme/render-cell";
import { comparisonModels } from "@/lib/heme/study";
import { CLASS_ORDER } from "@/lib/heme/types";
import type { CellClass, ModelReading, Morphology, Slide } from "@/lib/heme/types";
import { cn, formatMs, formatPct } from "@/lib/utils";

export const Route = createFileRoute("/lab")({ component: LabPage });

function LabPage() {
  const [slides, setSlides] = useState<Slide[]>(REFERENCE_SLIDES);
  const [selectedId, setSelectedId] = useState(REFERENCE_SLIDES[0]?.id ?? "S01");
  const [running, setRunning] = useState(false);
  const [morph, setMorph] = useState<Morphology | null>(null);
  const [readings, setReadings] = useState<ModelReading[] | null>(null);
  const [reveal, setReveal] = useState(false);
  const runGen = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const slide = slides.find((s) => s.id === selectedId) ?? slides[0];
  const models = useMemo(() => comparisonModels(), []);

  function selectSlide(id: string) {
    runGen.current += 1;
    setSelectedId(id);
    setRunning(false);
    setMorph(null);
    setReadings(null);
    setReveal(false);
  }

  async function run() {
    if (!slide) return;
    const gen = ++runGen.current;
    setRunning(true);
    setReadings([]);
    setReveal(false);
    try {
      const m = await readMorphology(slide.src);
      if (runGen.current !== gen) return;
      setMorph(m);
      const truth: CellClass = slide.cls ?? m.pred;
      const collected: ModelReading[] = [];
      await Promise.all(
        models.map(async (model) => {
          await wait(demoDelayMs(model.latencyMs));
          if (runGen.current !== gen) return;
          const reading = readStudyModel(model, truth, slide.id);
          collected.push(reading);
          collected.sort(
            (a, b) =>
              models.findIndex((x) => x.id === a.modelId) -
              models.findIndex((x) => x.id === b.modelId),
          );
          setReadings([...collected]);
        }),
      );
      if (runGen.current !== gen) return;
      setReveal(true);
    } finally {
      if (runGen.current === gen) setRunning(false);
    }
  }

  function synthesize() {
    const cls = CLASS_ORDER[Math.floor(Math.random() * CLASS_ORDER.length)] ?? "neu";
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const crowded = Math.random() > 0.65;
    const src = renderSyntheticCell(cls, seed, crowded);
    const id = `SYN-${seed.toString(16).slice(0, 6)}`;
    const next: Slide = {
      id,
      cls,
      src,
      source: "synthetic",
      difficulty: crowded ? "crowded" : "clear",
      seed,
    };
    setSlides((s) => [next, ...s]);
    selectSlide(id);
  }

  function onUpload(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result ?? "");
      const id = `UP-${Date.now().toString(36)}`;
      const next: Slide = {
        id,
        cls: null,
        src,
        source: "upload",
        difficulty: "clear",
      };
      setSlides((s) => [next, ...s]);
      selectSlide(id);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          Blind read
        </p>
        <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
          Microscope lab
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Pick a Wright–Giemsa slide, then run the study models. Labels stay
          hidden until inference finishes. Latency is scaled so you can feel
          ResNet18 versus the student; the printed milliseconds are the measured
          CPU numbers from the board.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <div className="mx-auto max-w-md">
            <Eyepiece
              src={slide?.src}
              alt={slide ? `Slide ${slide.id}` : "Empty stage"}
              scanning={running}
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="font-mono text-xs text-muted-foreground">
                {slide?.id}
                {slide?.source === "synthetic" ? " · synthetic" : null}
                {slide?.source === "upload" ? " · upload" : null}
              </p>
              {reveal && slide?.cls ? <ClassChip cls={slide.cls} /> : null}
              {reveal && !slide?.cls ? (
                <span className="text-xs text-muted-foreground">Unlabeled upload</span>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={run} disabled={!slide || running}>
              <Play className="size-4" />
              {running ? "Reading…" : "Run inference"}
            </Button>
            <Button variant="outline" onClick={synthesize}>
              <WandSparkles className="size-4" />
              Synthesize
            </Button>
            <Button variant="ghost" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" />
              Upload
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                onUpload(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </div>

          <div className="mt-8">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Slide tray
            </p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {slides.map((s) => (
                <SlideThumb
                  key={s.id}
                  slide={s}
                  selected={s.id === selectedId}
                  onSelect={() => selectSlide(s.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-xl bg-card p-4 shadow-[var(--shadow-border)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Study models
            </p>
            <ul className="mt-3 space-y-3">
              {models.map((model) => {
                const reading = readings?.find((r) => r.modelId === model.id);
                return (
                  <li key={model.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{model.short}</span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {formatMs(model.latencyMs)}
                      </span>
                    </div>
                    {reading ? (
                      <div className="mt-2">
                        <ClassChip cls={reading.pred} size="sm" />
                        <ProbBars probs={reading.probs} />
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {running ? "Waiting on this cost…" : "Not run"}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {morph ? (
            <div className="rounded-xl bg-card p-4 shadow-[var(--shadow-border)]">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Channel evidence
              </p>
              <p className="mt-2 text-sm">
                On-device morphology leans {classLabel(morph.pred)}{" "}
                <span className="font-mono tabular-nums text-muted-foreground">
                  {formatPct(morph.confidence)}
                </span>
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                {morph.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function ProbBars({ probs }: { probs: Record<CellClass, number> }) {
  return (
    <div className="mt-2 space-y-1">
      {CLASS_ORDER.map((c) => (
        <div key={c} className="flex items-center gap-2">
          <span className="w-8 font-mono text-[10px] text-muted-foreground">
            {CLASS_META[c].short}
          </span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground/70"
              style={{ width: `${Math.round((probs[c] ?? 0) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function SlideThumb({
  slide,
  selected,
  onSelect,
}: {
  slide: Slide;
  selected: boolean;
  onSelect: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "relative aspect-square overflow-hidden rounded-lg transition-[box-shadow,transform] duration-150",
        selected
          ? "shadow-[0_0_0_2px_var(--color-primary)]"
          : "shadow-[var(--shadow-border)] hover:shadow-[var(--shadow-border-hover)]",
      )}
      aria-pressed={selected}
      aria-label={`Slide ${slide.id}`}
    >
      {!loaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
      <img
        src={slide.src}
        alt=""
        crossOrigin="anonymous"
        className={cn(
          "size-full object-cover transition-opacity duration-200",
          loaded ? "opacity-100" : "opacity-0",
        )}
        onLoad={() => setLoaded(true)}
      />
    </button>
  );
}
