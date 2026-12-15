"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

/** Mensajes de error de un campo, enlazables con `aria-describedby`. */
export function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return (
    <p id={id} className="shake mt-1 text-sm font-semibold text-[var(--danger)]">
      {messages.join(" ")}
    </p>
  );
}

/** Error general del formulario (nunca texto de Supabase: viene de la Server Action). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="shake rounded-[var(--radius)] bg-[var(--danger)]/10 px-3 py-2 text-sm font-semibold text-[var(--danger)]"
    >
      {message}
    </p>
  );
}

/**
 * Botón de envío deshabilitado mientras la Server Action está en curso.
 * Sesión 109: destello, clic sonoro y tres puntos que saltan al guardar.
 */
export function SubmitButton({
  label,
  pendingLabel,
  arrow = false,
}: {
  label: string;
  pendingLabel: string;
  /** Flecha que avanza al pasar el ratón (pasos del onboarding, sesión 111). */
  arrow?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      data-sfx="click"
      className="shine px-6 py-3 text-base"
    >
      {pending ? (
        <>
          {pendingLabel}
          <span aria-hidden="true" className="dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </>
      ) : (
        <>
          {label}
          {arrow ? <Icon name="arrowRight" className="arrow-nudge h-4 w-4" /> : null}
        </>
      )}
    </Button>
  );
}

export const labelClass = "text-sm font-semibold";
export const hintClass = "text-xs text-[var(--muted)]";

/**
 * Mensaje de la validación en tiempo real (sesión 111, `useLiveValidation`):
 * vacío hasta que la persona sale del campo con un valor que no vale.
 */
export function LiveMessage({ name }: { name: string }) {
  return (
    <p
      id={`${name}-live`}
      aria-live="polite"
      className="field-live mt-1.5 flex items-center gap-1.5 text-sm font-medium text-[var(--danger)]"
    />
  );
}

/** Marca de campo correcto (decorativa: el estado lo dice el propio campo). */
export function FieldOk() {
  return (
    <span className="field-ok" aria-hidden="true">
      <Icon name="check" className="h-4 w-4" strokeWidth={2.6} />
    </span>
  );
}
