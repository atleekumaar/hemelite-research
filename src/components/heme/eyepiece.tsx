import { useState } from "react";
import { cn } from "@/lib/utils";

export function Eyepiece({
  src,
  alt,
  scanning = false,
  className,
}: {
  src?: string | null;
  alt: string;
  scanning?: boolean;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);

  if (src !== prevSrc) {
    setPrevSrc(src);
    setLoaded(false);
  }

  return (
    <div className={cn("eyepiece relative aspect-square w-full", className)}>
      {src ? (
        <>
          {!loaded && (
            <div className="absolute inset-0 animate-pulse rounded-full bg-muted" />
          )}
          <img
            src={src}
            alt={alt}
            crossOrigin="anonymous"
            className={cn(
              "size-full object-cover transition-opacity duration-300",
              loaded ? "opacity-100" : "opacity-0",
            )}
            onLoad={() => setLoaded(true)}
          />
        </>
      ) : (
        <div className="flex size-full items-center justify-center bg-muted">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            no slide
          </span>
        </div>
      )}
      {scanning ? <div className="scan-line" /> : null}
    </div>
  );
}
