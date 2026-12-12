import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

type ButtonVariant = "primary" | "cta" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/**
 * Botón base (sesión 101, UX-6). `primary` es el azul de marca; `cta`, el
 * naranja de las acciones de búsqueda. Estados: color más oscuro al pasar el
 * ratón (no opacidad, para no perder contraste), un leve hundimiento al
 * pulsar y un anillo de foco visible con teclado.
 */
export const buttonClasses = (variant: ButtonVariant = "primary", className?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius)] px-5 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50",
    variant === "primary" &&
      "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm hover:bg-[var(--accent-hover)] hover:shadow-md",
    variant === "cta" &&
      "bg-[var(--cta)] text-[var(--cta-foreground)] shadow-sm hover:bg-[var(--cta-hover)] hover:shadow-md",
    variant === "secondary" &&
      "border border-[var(--accent)] bg-[var(--card)] text-[var(--accent)] hover:bg-[var(--surface)]",
    variant === "ghost" && "text-[var(--accent)] hover:bg-[var(--surface)]",
    className
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", ...props }, ref) => (
    <button ref={ref} className={buttonClasses(variant, className)} {...props} />
  )
);
Button.displayName = "Button";
