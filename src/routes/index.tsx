import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyepiece } from "@/components/heme/eyepiece";
import { StudyTable } from "@/components/heme/study-table";
import { DATASET, HEADLINE, METHODS, STATEMENT } from "@/lib/heme/study";
import { formatPct } from "@/lib/utils";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-16">
        <div className="stagger-in max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Study 01 · leukocyte CNN
          </p>
          <h1 className="mt-4 font-display text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            Can we reduce CNN inference cost without losing the differential?
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">
            Blood-cell classification often has to run on clinic CPUs and edge
            devices. HemeLite replaces dense convolutions with depthwise-separable
            kernels, adds cheap channel attention, then distills a ResNet18 teacher
            into the student.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/lab">
                Open the lab
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/results">Read the ablation</Link>
            </Button>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md">
          <Eyepiece
            src="/cells/neutrophil-01.jpg"
            alt="Wright–Giemsa neutrophil under oil immersion"
          />
          <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Neutrophil · 100× oil · Wright–Giemsa
          </p>
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:grid-cols-3 sm:px-6">
          <Stat k="Accuracy" v={formatPct(HEADLINE.accuracy)} hint="HemeLite + KD" />
          <Stat k="Parameters" v={`−${formatPct(HEADLINE.paramReduction)}`} hint="vs ResNet18" />
          <Stat k="CPU latency" v={`−${formatPct(HEADLINE.latencyReduction)}`} hint="vs ResNet18" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          Existing → modification → result
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Narrative
            step="01"
            title="Existing"
            body="A ResNet18-style CNN classifies four Wright–Giemsa leukocytes. Strong accuracy, poor fit for low-resource clinical hardware."
          />
          <Narrative
            step="02"
            title="Modification"
            body="Depthwise-separable inverted residuals, SE channel attention, knowledge distillation from the ResNet teacher, then INT8."
          />
          <Narrative
            step="03"
            title="Result"
            body="96.9% accuracy at 0.86M parameters and 8.1 ms CPU — within 0.5 pp of the teacher, 12× smaller, 6× faster."
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl tracking-tight">Comparison board</h2>
          <Link
            to="/results"
            className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline"
          >
            Full metrics and ablation
          </Link>
        </div>
        <StudyTable />
        <p className="mt-3 text-xs text-muted-foreground">
          Test split {DATASET.test.toLocaleString()} images · ONNX Runtime CPU ·
          batch 1 · 224². Highlighted row is the distilled student.
        </p>
      </section>

      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Final statement
          </p>
          <blockquote className="mt-4 border-l border-accent pl-5 font-display text-xl leading-snug tracking-tight text-foreground sm:text-2xl">
            {STATEMENT}
          </blockquote>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl tracking-tight">Dataset and methods</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {DATASET.source}. Stain {DATASET.stain}. Train {DATASET.train.toLocaleString()}{" "}
          / val {DATASET.val.toLocaleString()} / test {DATASET.test.toLocaleString()}.
          Input {DATASET.input}.
        </p>
        <dl className="mt-8 grid gap-px overflow-hidden rounded-xl bg-border shadow-[var(--shadow-border)] sm:grid-cols-2">
          {METHODS.map((row) => (
            <div key={row.k} className="flex gap-4 bg-card px-4 py-4">
              <dt className="w-20 shrink-0 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                {row.k}
              </dt>
              <dd className="text-sm">{row.v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function Stat({ k, v, hint }: { k: string; v: string; hint: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
        {k}
      </p>
      <p className="mt-2 font-display text-3xl tabular-nums tracking-tight">{v}</p>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

function Narrative({
  step,
  title,
  body,
}: {
  step: string;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-xl bg-card p-5 shadow-[var(--shadow-border)]">
      <p className="font-mono text-[11px] text-muted-foreground">{step}</p>
      <h3 className="mt-2 font-display text-xl tracking-tight">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </article>
  );
}
