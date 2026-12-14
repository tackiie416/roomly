import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

type ButtonVariant = "primary" | "cta" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/**
 * Botón base (sesión 101, UX-6; píldora desde la sesión 103). `primary` es el
 * violeta de marca; `cta`, el coral de las acciones de búsqueda. Estados: color más oscuro al pasar el
 * ratón (no opacidad, para no perder contraste), un leve hundimiento al
 * pulsar y un anillo de foco visible con teclado.
 */
export const buttonClasses = (variant: ButtonVariant = "primary", className?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold tracking-[-0.01em] transition-[transform,background-color,box-shadow,color] duration-200 ease-[var(--ease)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
    variant === "primary" &&
      "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_6px_16px_-6px_rgb(107_43_217/0.6)] hover:bg-[var(--accent-hover)] hover:shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_12px_24px_-8px_rgb(107_43_217/0.6)]",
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
