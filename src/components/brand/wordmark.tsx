import Link from "next/link";
import { cn } from "@/lib/cn";
import { Spark } from "./sparks";

export function Wordmark({ className, tone = "light", href = "/" }: { className?: string; tone?: "light" | "ink"; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative inline-flex items-baseline after:absolute after:-inset-x-2 after:-inset-y-3 gap-1.5 font-display text-[1.35rem] leading-none font-extrabold tracking-[-0.03em] no-underline",
        tone === "light" ? "text-white" : "text-ink",
        className,
      )}
      aria-label="OFF CAMPUS, ir al inicio"
    >
      <span>OFF</span>
      <span className="font-semibold [font-stretch:80%]">CAMPUS</span>
      <Spark className="absolute -top-2.5 -right-4 size-3.5 transition-transform duration-500 ease-out group-hover:rotate-45" />
    </Link>
  );
}
