import type { ReactNode } from "react";
import { Mascot, type MascotVariant } from "@/components/brand/mascot";
import { Icon, type IconName } from "@/components/ui/icon";
import { SignOutButton } from "@/components/auth/sign-out-button";

/**
 * Marco del onboarding (sesión 111): a la izquierda, el recorrido completo
 * (perfil → preferencias → test) con el paso actual marcado y una barra que
 * avanza desde el paso anterior; a la derecha, el formulario del paso, que
 * entra deslizándose. En el móvil el recorrido se compacta arriba.
 *
 * Solo presentación: los guards y las Server Actions de cada página no
 * cambian. Sin JavaScript se ve igual, sin animaciones (html.js).
 */

export const ONBOARDING_STEPS: { title: string; text: string; icon: IconName }[] = [
  { title: "Tu perfil", text: "Nombre, edad y qué buscas.", icon: "user" },
  {
    title: "Tu casa ideal",
    text: "Ciudad, presupuesto, fechas y barrios.",
    icon: "home",
  },
  {
    title: "Test de convivencia",
    text: "29 preguntas rápidas, sin respuestas malas.",
    icon: "spark",
  },
];

export function OnboardingShell({
  step,
  title,
  description,
  mascot,
  children,
}: {
  /** Índice del paso actual (0 = perfil, 1 = preferencias). */
  step: number;
  title: string;
  description: ReactNode;
  mascot: MascotVariant;
  children: ReactNode;
}) {
  const total = ONBOARDING_STEPS.length;
  const percent = Math.round(((step + 1) / total) * 100);
  const from = Math.round((step / total) * 100);

  return (
    <main className="relative isolate min-h-[calc(100svh-65px)] overflow-x-clip px-4 pt-6 pb-16 sm:px-6 lg:pt-12">
      <div aria-hidden="true" className="aurora">
        <span className="top-[-12%] left-[-8%] h-[360px] w-[360px] bg-[var(--accent)]" />
        <span
          className="right-[-10%] bottom-[-10%] h-[320px] w-[320px] bg-[#ff6b4a]"
          style={{ animationDelay: "-8s" }}
        />
      </div>

      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-12">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="inline-flex rounded-full bg-[var(--card)] px-3 py-1 text-xs font-bold tracking-[0.18em] text-[var(--accent)] uppercase shadow-[var(--shadow-card)]">
            Paso {step + 1} de {total}
          </p>
          <div
            role="progressbar"
            aria-label="Progreso del registro"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface)]"
          >
            <div
              className="step-progress"
              data-testid="onboarding-progress"
              style={{ width: `${percent}%`, ["--from" as string]: `${from}%` }}
            />
          </div>

          <ol
            aria-label="Pasos del registro"
            className="mt-6 hidden flex-col gap-1 lg:flex"
          >
            {ONBOARDING_STEPS.map((item, index) => {
              const state = index < step ? "done" : index === step ? "current" : "next";
              return (
                <li
                  key={item.title}
                  aria-current={state === "current" ? "step" : undefined}
                  className={`flex items-start gap-3 rounded-2xl p-3 transition-colors ${
                    state === "current"
                      ? "bg-[var(--card)] shadow-[var(--shadow-card)]"
                      : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      state === "done"
                        ? "bg-[var(--success)] text-white"
                        : state === "current"
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "bg-[var(--surface)] text-[var(--muted)]"
                    }`}
                  >
                    <Icon
                      name={state === "done" ? "check" : item.icon}
                      className="h-[18px] w-[18px]"
                      strokeWidth={state === "done" ? 2.6 : 1.8}
                    />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-semibold ${
                        state === "next" ? "text-[var(--muted)]" : ""
                      }`}
                    >
                      {item.title}
                      {state === "done" ? (
                        <span className="sr-only"> (hecho)</span>
                      ) : null}
                    </span>
                    <span className="block text-xs text-[var(--muted)]">{item.text}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 hidden items-center gap-3 rounded-2xl border border-dashed border-[var(--border)] p-4 text-xs text-[var(--muted)] lg:flex">
            <Icon name="shield" className="h-5 w-5 shrink-0 text-[var(--accent)]" />
            Nadie ve tu email ni tu fecha de nacimiento. Puedes cambiarlo todo después.
          </div>
        </aside>

        <section className="step-in min-w-0">
          <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-raised)] sm:p-9">
            <header className="flex items-start gap-4">
              <span className="shrink-0 rounded-2xl bg-[var(--surface)] p-1.5">
                <Mascot variant={mascot} className="emoji float h-14 w-14" />
              </span>
              <div className="min-w-0">
                <h1 className="display text-3xl sm:text-4xl">{title}</h1>
                <p className="mt-2 text-sm text-[var(--muted)]">{description}</p>
              </div>
            </header>
            <div className="mt-8">{children}</div>
          </div>
          <div className="mt-5 flex justify-center">
            <SignOutButton />
          </div>
        </section>
      </div>
    </main>
  );
}
