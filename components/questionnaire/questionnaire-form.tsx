"use client";

import { Icon, type IconName } from "@/components/ui/icon";
import Link from "next/link";
import { useActionState, useState, type ChangeEvent, type ReactNode } from "react";
import {
  submitQuestionnaire,
  type QuestionnaireFormState,
} from "@/app/actions/compatibility";
import type { Question, QuestionCategory } from "@/lib/matching/types";
import {
  FieldError,
  FormError,
  SubmitButton,
} from "@/components/onboarding/form-controls";
import { Mascot } from "@/components/brand/mascot";
import { playSfx } from "@/lib/fx/sound";

/**
 * Formulario del test de compatibilidad (`/test`, Fase 3.5).
 *
 * Sesión 106: a pantalla completa, como un juego. Una capa fija ocupa toda la
 * pantalla y se desplaza por tarjetas con `scroll-snap` obligatorio: al pasar,
 * solo se ve una pregunta (la presentación, cada pregunta y el final). Arriba,
 * el progreso, «Guardar y seguir luego» y salir. Con JavaScript, al responder
 * una pregunta nueva salta a la siguiente pendiente y el progreso se actualiza
 * al momento.
 *
 * Sigue siendo un único formulario con todas las preguntas y botones de
 * opción reales (D7): sin JavaScript, el `scroll-snap` es CSS y el envío es el
 * mismo. Se puede guardar a medias (el servidor guarda el progreso); con todas
 * respondidas, el servidor marca el test como completado y lleva a
 * `/explorar`. En las escalas de valoración solo se etiquetan los extremos.
 *
 * Backlog de la Fase 3 (sesión 81): con alguna respuesta ya marcada, cada
 * pregunta sin responder lo indica («Sin responder») y un enlace lleva a la
 * primera. Son anclas normales (`#q-<id>`): funcionan sin JavaScript.
 */

const initialState: QuestionnaireFormState = {};

/** Tema de cada categoría: solo presentación (los ids y la puntuación no cambian). */
export const CATEGORY_THEME: Readonly<
  Record<QuestionCategory, { icon: IconName; title: string }>
> = {
  cleanliness: { icon: "broom", title: "Orden y limpieza" },
  schedules: { icon: "moon", title: "Horarios" },
  noise: { icon: "volume", title: "Ruido" },
  parties: { icon: "party", title: "Fiestas" },
  guests: { icon: "sofa", title: "Visitas" },
  smoking: { icon: "smoke", title: "Fumar en casa" },
  pets: { icon: "paw", title: "Mascotas" },
  study: { icon: "book", title: "Estudio en casa" },
  personality: { icon: "chat", title: "Forma de convivir" },
};

/** Cada pantalla del test: ocupa el alto visible y encaja al desplazarse. */
const SCREEN =
  "flex min-h-[100svh] snap-start snap-always flex-col justify-center px-4 pt-24 pb-10";

export function QuestionnaireForm({
  questions,
  initialValues,
  submitLabel,
  intro,
  exitHref,
}: {
  questions: readonly Question[];
  initialValues: Record<string, string>;
  submitLabel: string;
  /** Primera pantalla (presentación y estado del test). */
  intro?: ReactNode;
  /** Adónde lleva «Salir» (sin guardar). */
  exitHref: string;
}) {
  const [state, action] = useActionState(submitQuestionnaire, initialState);
  const values = state.values ?? initialValues;

  return (
    <form key={JSON.stringify(state.values ?? null)} action={action}>
      <div
        data-testid="test-screens"
        className="fixed inset-0 z-50 snap-y snap-mandatory overflow-y-auto bg-[var(--background)]"
      >
        <QuestionList
          questions={questions}
          values={values}
          errors={state.fieldErrors ?? {}}
          intro={intro}
          exitHref={exitHref}
          status={
            <>
              <FormError message={state.formError} />
              {state.success ? (
                <p
                  role="status"
                  className="rounded-full bg-[var(--highlight)] px-4 py-2 text-sm font-bold text-[var(--brand-dark)]"
                >
                  {state.success}
                </p>
              ) : null}
            </>
          }
          submit={<SubmitButton label={submitLabel} pendingLabel="Guardando…" />}
        />
      </div>
    </form>
  );
}

/**
 * Las pantallas, con el estado en vivo de lo marcado. Vive dentro del `<form>`
 * con `key`: cuando el servidor devuelve otros valores, se vuelve a montar.
 */
function QuestionList({
  questions,
  values,
  errors,
  intro,
  exitHref,
  status,
  submit,
}: {
  questions: readonly Question[];
  values: Record<string, string | string[]>;
  errors: Record<string, string[] | undefined>;
  intro?: ReactNode;
  exitHref: string;
  status: ReactNode;
  submit: ReactNode;
}) {
  // Un valor repetido en el envío llega como lista: cuenta el primero.
  const valueOf = (id: string) => {
    const value = values[id];
    return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  };
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, valueOf(q.id)]))
  );
  const isAnswered = (id: string) => Boolean(picked[id]);
  const answeredCount = questions.filter((q) => isAnswered(q.id)).length;
  const started = answeredCount > 0;
  const unanswered = started ? questions.filter((q) => !isAnswered(q.id)) : [];
  const done = answeredCount === questions.length;
  const percent = Math.round((answeredCount / questions.length) * 100);

  function onPick(event: ChangeEvent<HTMLInputElement>, index: number) {
    const { name, value } = event.target;
    const wasNew = !picked[name];
    const next = { ...picked, [name]: value };
    setPicked(next);
    // Sesión 107: un «pop» al responder y un arpegio al completar la última.
    const nowDone = questions.every((q) => next[q.id]);
    playSfx(nowDone && !done ? "success" : "pop");
    if (!wasNew) return;
    // Salta a la siguiente pregunta sin responder (después de esta, o la
    // primera); si no queda ninguna, a la pantalla final.
    const pending =
      questions.slice(index + 1).find((q) => !next[q.id]) ??
      questions.find((q) => !next[q.id]);
    document
      .getElementById(pending ? `q-${pending.id}-screen` : "test-final")
      ?.scrollIntoView({ block: "start", behavior: "auto" });
  }

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[60] px-3 pt-3">
        <div className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)]/95 p-1.5 pl-2 shadow-[var(--shadow-card)] backdrop-blur">
          <Link
            href={exitHref}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-bold text-[var(--muted)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Icon name="close" className="h-[18px] w-[18px]" />
            <span className="sr-only">Salir del test sin guardar</span>
          </Link>
          <div
            role="progressbar"
            aria-label="Preguntas respondidas"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={answeredCount}
            className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface)]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--cta)] transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span
            className="text-sm font-extrabold whitespace-nowrap"
            data-testid="progress"
          >
            {answeredCount}/{questions.length}
          </span>
          <Icon
            name={done ? "flag" : percent >= 50 ? "sparkles" : "rocket"}
            className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-[var(--brand-dark)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          >
            Guardar y seguir luego
          </button>
        </div>
        <div className="mx-auto mt-2 flex max-w-xl justify-center">{status}</div>
      </div>

      <section className={SCREEN}>
        <div className="mx-auto w-full max-w-xl">{intro}</div>
        <p className="mt-6 text-center text-sm font-bold text-[var(--muted)]">
          <a href={`#q-${questions[0]?.id}-screen`} className="underline">
            Empezar ↓
          </a>
        </p>
      </section>

      {questions.map((question, index) => {
        const theme = CATEGORY_THEME[question.category];
        const options: number[] = [];
        for (let value = question.scale.min; value <= question.scale.max; value++)
          options.push(value);
        const allLabelled = options.every((value) => question.labels[value]);
        const errorId = `${question.id}-error`;
        const helpId = `${question.id}-help`;
        const describedBy = [
          question.help ? helpId : null,
          errors[question.id] ? errorId : null,
        ]
          .filter(Boolean)
          .join(" ");
        const answered = isAnswered(question.id);

        return (
          <section key={question.id} id={`q-${question.id}-screen`} className={SCREEN}>
            <fieldset
              id={`q-${question.id}`}
              aria-describedby={describedBy || undefined}
              className="group mx-auto flex w-full max-w-xl flex-col gap-5"
            >
              <legend className="sr-only">
                {index + 1}. {question.text}
              </legend>
              <div aria-hidden="true" className="flex items-center gap-2">
                <span className="emoji flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface)] text-[var(--accent)]">
                  <Icon name={theme.icon} className="h-6 w-6" />
                </span>
                <span className="text-xs font-extrabold tracking-widest text-[var(--accent)] uppercase">
                  {theme.title} · {index + 1}/{questions.length}
                </span>
                {answered ? (
                  <span className="ml-auto rounded-full bg-[var(--highlight)] p-1 text-[var(--brand-dark)]">
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />
                  </span>
                ) : null}
              </div>
              <p aria-hidden="true" className="display text-3xl sm:text-4xl">
                {question.text}
              </p>
              {started && !answered ? (
                <span
                  className="self-start rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--muted)]"
                  data-testid="unanswered"
                >
                  Sin responder
                </span>
              ) : null}
              {question.help ? (
                <p id={helpId} className="text-sm text-[var(--muted)]">
                  {question.help}
                </p>
              ) : null}

              {allLabelled ? (
                <div className="flex flex-col gap-2.5">
                  {options.map((value) => (
                    <label key={value} className="relative block">
                      <input
                        type="radio"
                        name={question.id}
                        value={value}
                        defaultChecked={valueOf(question.id) === String(value)}
                        onChange={(event) => onPick(event, index)}
                        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none rounded-[var(--radius)] opacity-0"
                      />
                      <span className="pick block rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--card)] px-5 py-4 text-base font-bold shadow-[var(--shadow-card)] transition-all peer-checked:scale-[1.02] peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-white peer-hover:border-[var(--accent)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-2">
                        {question.labels[value]}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <div>
                  <div className="flex justify-between gap-2">
                    {options.map((value) => (
                      <label key={value} className="relative block">
                        <input
                          type="radio"
                          name={question.id}
                          value={value}
                          defaultChecked={valueOf(question.id) === String(value)}
                          onChange={(event) => onPick(event, index)}
                          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none rounded-full opacity-0"
                        />
                        <span className="pick flex h-14 w-14 items-center justify-center rounded-full border-2 border-[var(--border)] bg-[var(--card)] text-lg font-extrabold shadow-[var(--shadow-card)] transition-all peer-checked:scale-125 peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-white peer-hover:border-[var(--accent)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-2 sm:h-16 sm:w-16">
                          {value}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between gap-4 text-sm font-semibold text-[var(--muted)]">
                    <span>{question.labels[question.scale.min]}</span>
                    <span className="text-right">
                      {question.labels[question.scale.max]}
                    </span>
                  </div>
                </div>
              )}
              <FieldError id={errorId} messages={errors[question.id]} />
            </fieldset>
          </section>
        );
      })}

      <section id="test-final" className={`${SCREEN} items-center text-center`}>
        <Mascot variant={done ? "heart" : "study"} className="float h-28 w-28" />
        <p className="display mt-4 text-3xl">{done ? "¡Todo respondido!" : "¡Casi!"}</p>
        <p className="mt-2 max-w-sm text-[var(--muted)]">
          {done
            ? "Guarda y descubre con quién encajas."
            : "Puedes guardar ahora y terminar más tarde."}
        </p>
        {unanswered.length > 0 ? (
          <p className="mt-4 text-sm" data-testid="unanswered-summary">
            {unanswered.length === 1
              ? "Te queda 1 pregunta sin responder: "
              : `Te quedan ${unanswered.length} preguntas sin responder: `}
            <a href={`#q-${unanswered[0].id}-screen`} className="font-semibold underline">
              ir a la primera
            </a>
            .
          </p>
        ) : null}
        <div className="mt-6">{submit}</div>
      </section>
    </>
  );
}
