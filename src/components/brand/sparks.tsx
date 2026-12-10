import { cn } from "@/lib/cn";

/** Four-point gold sparks, after the stars in the Innovation Challenge artwork. */
export function Spark({ className, animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("fill-gold", animated && "anim-spark", className)}>
      <path d="M12 0c.6 5.6 2.4 7.4 8 8-5.6.6-7.4 2.4-8 8-.6-5.6-2.4-7.4-8-8 5.6-.6 7.4-2.4 8-8z" transform="translate(0 4)" />
    </svg>
  );
}

export function SparkCluster({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 48" aria-hidden="true" className={cn("fill-gold", className)}>
      <path className="anim-spark" d="M20 2c.4 3.6 1.6 4.8 5.2 5.2-3.6.4-4.8 1.6-5.2 5.2-.4-3.6-1.6-4.8-5.2-5.2 3.6-.4 4.8-1.6 5.2-5.2z" />
      <path className="anim-spark" style={{ animationDelay: "0.6s" }} d="M38 10c.5 4.4 1.9 5.8 6.3 6.3-4.4.5-5.8 1.9-6.3 6.3-.5-4.4-1.9-5.8-6.3-6.3 4.4-.5 5.8-1.9 6.3-6.3z" />
      <path className="anim-spark" style={{ animationDelay: "1.2s" }} d="M24 22c.4 3.2 1.4 4.2 4.6 4.6-3.2.4-4.2 1.4-4.6 4.6-.4-3.2-1.4-4.2-4.6-4.6 3.2-.4 4.2-1.4 4.6-4.6z" />
      <path d="M52 26c.3 2.4 1.1 3.2 3.5 3.5-2.4.3-3.2 1.1-3.5 3.5-.3-2.4-1.1-3.2-3.5-3.5 2.4-.3 3.2-1.1 3.5-3.5z" />
      <path d="M10 30c.3 2.4 1.1 3.2 3.5 3.5-2.4.3-3.2 1.1-3.5 3.5-.3-2.4-1.1-3.2-3.5-3.5 2.4-.3 3.2-1.1 3.5-3.5z" />
    </svg>
  );
}
