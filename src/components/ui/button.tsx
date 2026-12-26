import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { LinkPending } from "./link-pending";

export const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap no-underline transition-[transform,background-color,box-shadow,color] duration-200 ease-out active:translate-y-px has-data-pending:cursor-progress has-data-pending:opacity-70 motion-safe:has-data-pending:animate-pulse disabled:pointer-events-none disabled:opacity-55 select-none",
  {
    variants: {
      variant: {
        // on paper
        primary: "bg-ember text-white shadow-[0_6px_14px_-6px_rgb(94_29_10/0.7)] hover:bg-[#a9360f] hover:shadow-[0_8px_18px_-6px_rgb(94_29_10/0.75)]",
        outline: "border-2 border-ink/85 text-ink hover:bg-ink hover:text-paper",
        ghost: "text-ink-soft hover:bg-ink/6 hover:text-ink",
        danger: "bg-bad text-white hover:bg-[#8f1b12]",
        // on the orange field
        light: "bg-paper text-ink shadow-[0_6px_16px_-8px_rgb(60_15_0/0.6)] hover:bg-white",
        "outline-light": "border-2 border-white/90 text-white hover:bg-white hover:text-ember",
      },
      size: {
        // 36px with a mouse, 44px where fingers are the pointer
        sm: "h-9 px-4 text-sm pointer-coarse:h-11",
        md: "h-11 px-5 text-[0.95rem]",
        lg: "h-13 px-7 text-[1.05rem]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Variants = VariantProps<typeof buttonStyles>;

export function Button({
  className,
  variant,
  size,
  loading,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & Variants & { loading?: boolean }) {
  return (
    <button className={cn(buttonStyles({ variant, size }), className)} disabled={loading || props.disabled} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  className,
  variant,
  size,
  href,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & Variants & { href: string; prefetch?: boolean }) {
  return (
    <Link href={href} className={cn(buttonStyles({ variant, size }), className)} {...props}>
      {children}
      <LinkPending />
    </Link>
  );
}
