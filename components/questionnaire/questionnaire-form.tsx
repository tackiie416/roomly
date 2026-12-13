"use client";

import { useActionState, useState, type ChangeEvent } from "react";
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

/**
 * Formulario del test de compatibilidad (`/test`, Fase 3.5). Sesión 104: estilo
 * de app (tarjetas por pregunta, temas con emoji, opciones grandes, barra de
 * progreso y avance automático a la siguiente sin responder).
 *
 * Sigue siendo un único formulario con todas las preguntas y botones de
 * opción reales (D7): funciona igual sin JavaScript. Con JavaScript, la barra
 * de progreso y las marcas «Sin responder» se actualizan al momento y, al
 * responder una pregunta nueva, la página baja a la siguiente pendiente. Se
 * puede guardar a medias (el servidor guarda el progreso); con todas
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
  Record<QuestionCategory, { emoji: string; title: string }>
> = {
  cleanliness: { emoji: "🧽", title: "Orden y limpieza" },
  schedules: { emoji: "🌙", title: "Horarios" },
  noise: { emoji: "🔊", title: "Ruido" },
  parties: { emoji: "🎉", title: "Fiestas" },
  guests: { emoji: "🛋️", title: "Visitas" },
  smoking: { emoji: "🚬", title: "Fumar en casa" },
  pets: { emoji: "🐾", title: "Mascotas" },
  study: { emoji: "📚", title: "Estudio en casa" },
  personality: { emoji: "💬", title: "Forma de convivir" },
};

export function QuestionnaireForm({
  questions,
  initialValues,
  submitLabel,
}: {
  questions: readonly Question[];
  initialValues: Record<string, string>;
  submitLabel: string;
}) {
  const [state, action] = useActionState(submitQuestionnaire, initialState);
  const values = state.values ?? initialValues;

  return (
    <form
      key={JSON.stringify(state.values ?? null)}
      action={action}
      className="flex flex-col gap-5"
    >
      <QuestionList
        questions={questions}
        values={values}
        errors={state.fieldErrors ?? {}}
      />
      <FormError message={state.formError} />
      {state.success ? (
        <p role="status" className="text-sm font-semibold text-green-700">
          {state.success}
        </p>
      ) : null}
      <SubmitButton label={submitLabel} pendingLabel="Guardando…" />
    </form>
  );
}

/**
 * Las preguntas, con el estado en vivo de lo marcado. Vive dentro del `<form>`
 * con `key`: cuando el servidor devuelve otros valores, se vuelve a montar.
 */
function QuestionList({
  questions,
  values,
  errors,
}: {
  questions: readonly Question[];
  values: Record<string, string | string[]>;
  errors: Record<string, string[] | undefined>;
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
    if (!wasNew) return;
    // Baja a la siguiente pregunta sin responder (después de esta, o la primera).
    const pending =
      questions.slice(index + 1).find((q) => !next[q.id]) ??
      questions.find((q) => !next[q.id]);
    if (pending) {
      document
        .getElementById(`q-${pending.id}`)
        ?.scrollIntoView({ block: "center", behavior: "auto" });
    }
  }

  return (
    <>
      <div className="sticky top-2 z-20 rounded-full border border-[var(--border)] bg-[var(--card)]/95 p-2 pl-4 shadow-[var(--shadow-card)] backdrop-blur">
        <div className="flex items-center gap-3">
          <span
            className="text-sm font-extrabold whitespace-nowrap"
            data-testid="progress"
          >
            {answeredCount}/{questions.length}
          </span>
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
          <span aria-hidden="true" className="text-lg">
            {done ? "🏁" : percent >= 50 ? "🔥" : "🚀"}
          </span>
        </div>
      </div>

      {unanswered.length > 0 ? (
        <p className="text-sm" data-testid="unanswered-summary">
          {unanswered.length === 1
            ? "Te queda 1 pregunta sin responder: "
            : `Te quedan ${unanswered.length} preguntas sin responder: `}
          <a href={`#q-${unanswered[0].id}`} className="font-semibold underline">
            ir a la primera
          </a>
          .
        </p>
      ) : null}

      {questions.map((question, index) => {
        const theme = CATEGORY_THEME[question.category];
        const firstOfCategory =
          index === 0 || questions[index - 1].category !== question.category;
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
          <div key={question.id} className="flex flex-col gap-3">
            {firstOfCategory ? (
              <h2 className="display mt-4 flex items-center gap-2 text-2xl">
                <span aria-hidden="true">{theme.emoji}</span>
                {theme.title}
              </h2>
            ) : null}
            <fieldset
              id={`q-${question.id}`}
              aria-describedby={describedBy || undefined}
              className={`flex scroll-mt-24 flex-col gap-3 rounded-[var(--radius-lg)] border-2 bg-[var(--card)] p-5 shadow-[var(--shadow-card)] transition-colors ${
                answered ? "border-[var(--highlight)]" : "border-[var(--border)]"
              }`}
            >
              <legend className="sr-only">
                {index + 1}. {question.text}
              </legend>
              <div aria-hidden="true" className="flex items-start gap-3">
                <span
                  className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-2 text-xs font-extrabold ${
                    answered
                      ? "bg-[var(--highlight)] text-[var(--brand-dark)]"
                      : "bg-[var(--surface)] text-[var(--accent)]"
                  }`}
                >
                  {answered ? "✓" : index + 1}
                </span>
                <p className="pt-1 text-base leading-snug font-bold">{question.text}</p>
              </div>
              {started && !answered ? (
                <span
                  className="self-start rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--muted)]"
                  data-testid="unanswered"
                >
                  Sin responder
                </span>
              ) : null}
              {question.help ? (
                <p id={helpId} className="text-xs text-[var(--muted)]">
                  {question.help}
                </p>
              ) : null}

              {allLabelled ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                      <span className="block rounded-[var(--radius)] border-2 border-[var(--border)] px-4 py-3 text-sm font-semibold transition-all peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-white peer-hover:border-[var(--accent)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-2">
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
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--border)] text-base font-extrabold transition-all peer-checked:scale-110 peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-white peer-hover:border-[var(--accent)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-2 sm:h-14 sm:w-14">
                          {value}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between gap-4 text-xs text-[var(--muted)]">
                    <span>{question.labels[question.scale.min]}</span>
                    <span className="text-right">
                      {question.labels[question.scale.max]}
                    </span>
                  </div>
                </div>
              )}
              <FieldError id={errorId} messages={errors[question.id]} />
            </fieldset>
          </div>
        );
      })}

      {done ? (
        <div
          role="status"
          className="flex items-center gap-4 rounded-[var(--radius-lg)] bg-[var(--highlight)] p-5 text-[var(--brand-dark)]"
        >
          <Mascot variant="heart" className="h-16 w-16 shrink-0" />
          <p className="font-bold">
            ¡Todo respondido! Guarda y descubre con quién encajas.
          </p>
        </div>
      ) : null}
    </>
  );
}
