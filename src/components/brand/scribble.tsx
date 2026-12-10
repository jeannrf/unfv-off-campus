import { cn } from "@/lib/cn";

type Dir = "down-left" | "down-right" | "up-left" | "left" | "right";

const ARROWS: Record<Dir, string> = {
  "down-left": "M70 6 C 58 26, 40 40, 12 46 M12 46 l10 -10 M12 46 l13 4",
  "down-right": "M10 6 C 22 26, 40 40, 68 46 M68 46 l-13 4 M68 46 l-10 -10",
  "up-left": "M70 44 C 56 30, 38 14, 12 8 M12 8 l13 -3 M12 8 l9 10",
  left: "M74 26 C 54 18, 32 32, 10 26 M10 26 l11 -8 M10 26 l11 8",
  right: "M6 26 C 26 18, 48 32, 70 26 M70 26 l-11 -8 M70 26 l-11 8",
};

/** A handwritten margin note with a drawn arrow, as on a passed note. */
export function Scribble({ children, arrow, className, arrowClassName }: {
  children: React.ReactNode;
  arrow: Dir;
  className?: string;
  arrowClassName?: string;
}) {
  return (
    <span className={cn("hand pointer-events-none flex items-center gap-1 text-[1.35rem] leading-tight text-white select-none", className)}>
      {(arrow === "left" || arrow === "up-left" || arrow === "down-left") && (
        <svg viewBox="0 0 80 52" aria-hidden="true" className={cn("h-10 w-16 shrink-0 fill-none stroke-white", arrowClassName)} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d={ARROWS[arrow]} />
        </svg>
      )}
      <span className="-rotate-2">{children}</span>
      {(arrow === "right" || arrow === "down-right") && (
        <svg viewBox="0 0 80 52" aria-hidden="true" className={cn("h-10 w-16 shrink-0 fill-none stroke-white", arrowClassName)} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d={ARROWS[arrow]} />
        </svg>
      )}
    </span>
  );
}
