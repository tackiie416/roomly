"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { submitOwnProfile, type ProfileFormState } from "@/app/actions/profile";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/social/social-ui";
import { latestBirthDateForAge } from "@/lib/validation/common";
import { MINIMUM_AGE_YEARS } from "@/lib/validation/profile";
import {
  FieldError,
  FieldOk,
  FormError,
  LiveMessage,
  SubmitButton,
  hintClass,
  labelClass,
} from "@/components/onboarding/form-controls";
import { useLiveValidation } from "@/components/onboarding/live-validation";
import {
  SEEKING_ICONS,
  SEEKING_STATUS_OPTIONS,
} from "@/components/onboarding/profile-form";

/**
 * Edición del perfil propio (`/perfil`, Fase 2.4). Formulario HTML + Server
 * Action: funciona también sin JavaScript. Solo contiene los campos
 * editables (los de `profileUpdateSchema`); nunca `id`, `role`,
 * `deleted_at` ni `onboarding_completed_at`. Las reglas (longitudes, edad
 * mínima) las aplica el servidor; aquí solo hay ayudas del navegador.
 *
 * Sesión 116: formulario «vivo» con la energía del test. A un lado, la vista
 * previa de cómo te ven las personas compatibles (avatar de iniciales,
 * nombre, edad, «Sobre ti» e Instagram) y cuánto tienes completado, que se
 * actualizan mientras escribes (con JavaScript; sin él, muestran lo
 * guardado). Al otro, los campos en bloques, «¿Qué estás buscando?» como
 * tarjetas, contador en «Sobre ti» y validación en tiempo real. No hay foto
 * de perfil (M3, fuera de alcance): el avatar son tus iniciales.
 */

const BIO_MAX_LENGTH = 500;

/** Edad en años a partir de `AAAA-MM-DD` (solo para la vista previa). */
function ageFrom(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age >= 0 && age < 130 ? age : null;
}

type Draft = {
  full_name: string;
  date_of_birth: string;
  seeking_status: string;
  bio: string;
  instagram_handle: string;
};

const COMPLETION_FIELDS: (keyof Draft)[] = [
  "full_name",
  "date_of_birth",
  "seeking_status",
  "bio",
  "instagram_handle",
];

function Block({
  icon,
  title,
  children,
}: {
  icon: "user" | "search" | "chat" | "settings";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="form-section flex flex-col gap-5">
      <h2 className="flex items-center gap-3 text-base font-semibold tracking-tight">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)]"
        >
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function OwnProfileForm({
  initialValues,
}: {
  initialValues: Record<string, string>;
}) {
  const [state, action] = useActionState<ProfileFormState, FormData>(
    submitOwnProfile,
    {}
  );
  const values = state.values ?? initialValues;
  const errors = state.fieldErrors ?? {};
  const text = (key: string) =>
    typeof values[key] === "string" ? (values[key] as string) : "";

  const formRef = useRef<HTMLFormElement>(null);
  useLiveValidation(formRef);

  const initialDraft: Draft = {
    full_name: text("full_name"),
    date_of_birth: text("date_of_birth"),
    seeking_status: text("seeking_status"),
    bio: text("bio"),
    instagram_handle: text("instagram_handle"),
  };
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [draftKey, setDraftKey] = useState(JSON.stringify(values));
  // Tras guardar (o volver con errores), la vista previa parte de lo que hay.
  if (draftKey !== JSON.stringify(values)) {
    setDraftKey(JSON.stringify(values));
    setDraft(initialDraft);
  }
  const onInput = (event: FormEvent<HTMLFormElement>) => {
    const target = event.target as HTMLInputElement;
    if (target.name in initialDraft)
      setDraft((current) => ({ ...current, [target.name]: target.value }));
  };

  const filled = COMPLETION_FIELDS.filter((key) => draft[key].trim() !== "").length;
  const percent = Math.round((filled / COMPLETION_FIELDS.length) * 100);
  const age = ageFrom(draft.date_of_birth);
  const handle = draft.instagram_handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/$/, "");
  const seeking = SEEKING_STATUS_OPTIONS.find((o) => o.value === draft.seeking_status);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div
          className="rounded-[var(--radius-lg)] bg-[var(--brand-dark)] p-6 text-white shadow-[var(--shadow-raised)]"
          data-testid="profile-preview"
        >
          <p className="text-xs font-bold tracking-[0.16em] text-white/70 uppercase">
            Así te ven
          </p>
          <div className="mt-4 flex items-center gap-4">
            <Avatar
              seed={draft.full_name || "roomly"}
              name={draft.full_name || "?"}
              size="lg"
            />
            <div className="min-w-0">
              <p className="truncate text-xl font-bold tracking-tight">
                {draft.full_name.trim() || "Tu nombre"}
              </p>
              <p className="text-sm text-white/75">
                {age !== null ? `${age} años` : "Tu edad"}
              </p>
            </div>
          </div>
          {seeking ? (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium">
              <Icon name={SEEKING_ICONS[seeking.value]} className="h-4 w-4" />
              {seeking.label}
            </p>
          ) : null}
          <p className="mt-4 line-clamp-4 text-sm text-white/85">
            {draft.bio.trim() || "Cuéntales algo de ti en «Sobre ti»."}
          </p>
          {handle ? (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--highlight)] px-3 py-1.5 text-sm font-semibold text-[var(--brand-dark)]">
              <Icon name="camera" className="h-4 w-4" />@{handle.toLowerCase()}
            </p>
          ) : null}
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Perfil completado</span>
            <span className="text-[var(--accent)]">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Perfil completado"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface)]"
          >
            <div className="step-progress" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-3 text-sm text-[var(--muted)]">
            {percent === 100
              ? "¡Perfil al completo! Así es más fácil que encajéis."
              : "Un perfil completo genera más confianza al hacer match."}
          </p>
        </div>
      </aside>

      {/* `key`: React vacía el formulario tras la acción; así se vuelve a montar
          con lo enviado (si hay errores) o con lo guardado. */}
      <form
        ref={formRef}
        key={JSON.stringify(values)}
        action={action}
        onInput={onInput}
        onChange={onInput}
        className="flex min-w-0 flex-col gap-5"
      >
        <Block icon="user" title="Lo básico">
          <div data-field>
            <label htmlFor="full_name" className={labelClass}>
              Nombre
            </label>
            <Input
              id="full_name"
              name="full_name"
              required
              maxLength={100}
              autoComplete="name"
              data-msg-missing="Dinos cómo te llamas."
              data-msg-too-long="Ese nombre es muy largo: máximo 100 caracteres."
              defaultValue={text("full_name")}
              aria-invalid={Boolean(errors.full_name)}
              aria-describedby={
                errors.full_name ? "full_name-error full_name-live" : "full_name-live"
              }
              className="mt-1.5 pr-10"
            />
            <FieldOk />
            <LiveMessage name="full_name" />
            <FieldError id="full_name-error" messages={errors.full_name} />
          </div>

          <div data-field>
            <label htmlFor="date_of_birth" className={labelClass}>
              Fecha de nacimiento
            </label>
            <Input
              id="date_of_birth"
              name="date_of_birth"
              type="date"
              required
              autoComplete="bday"
              // Coherencia (sesión 100): el calendario no ofrece fechas de menores
              // de edad ni futuras. La regla real es del servidor y de la BD
              // (`dateOfBirthSchema`, `chk_min_age`); el día puede diferir entre
              // servidor y navegador cerca de medianoche UTC.
              max={latestBirthDateForAge(MINIMUM_AGE_YEARS)}
              suppressHydrationWarning
              data-msg-missing="Necesitamos tu fecha de nacimiento (no se muestra)."
              data-msg-max="Para usar Roomly tienes que tener al menos 18 años."
              defaultValue={text("date_of_birth")}
              aria-invalid={Boolean(errors.date_of_birth)}
              aria-describedby={
                errors.date_of_birth
                  ? "date_of_birth-error date_of_birth-live"
                  : "date_of_birth-hint date_of_birth-live"
              }
              className="mt-1.5 pr-10"
            />
            <FieldOk />
            <p id="date_of_birth-hint" className={`mt-1.5 ${hintClass}`}>
              Tienes que tener al menos 18 años. Solo se ve tu edad, nunca la fecha.
            </p>
            <LiveMessage name="date_of_birth" />
            <FieldError id="date_of_birth-error" messages={errors.date_of_birth} />
          </div>
        </Block>

        <Block icon="search" title="¿Qué estás buscando?">
          <fieldset
            data-field
            aria-invalid={Boolean(errors.seeking_status)}
            aria-describedby={
              errors.seeking_status
                ? "seeking_status-error seeking_status-live"
                : "seeking_status-live"
            }
          >
            <legend className="sr-only">¿Qué estás buscando?</legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {SEEKING_STATUS_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="choice choice-stack text-sm font-medium sm:min-h-[120px]"
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="choice-icon" aria-hidden="true">
                      <Icon name={SEEKING_ICONS[option.value]} className="h-5 w-5" />
                    </span>
                    <input
                      type="radio"
                      name="seeking_status"
                      value={option.value}
                      required
                      data-msg-missing="Elige una opción."
                      defaultChecked={values.seeking_status === option.value}
                    />
                  </span>
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            <LiveMessage name="seeking_status" />
            <FieldError id="seeking_status-error" messages={errors.seeking_status} />
          </fieldset>
        </Block>

        <Block icon="chat" title="Tu toque personal">
          <div data-field>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="bio" className={labelClass}>
                Sobre ti{" "}
                <span className="font-normal text-[var(--muted)]">(opcional)</span>
              </label>
              <span
                aria-hidden="true"
                data-testid="bio-counter"
                className={`text-xs font-semibold tabular-nums ${
                  draft.bio.length > BIO_MAX_LENGTH - 50
                    ? "text-[var(--cta)]"
                    : "text-[var(--muted)]"
                }`}
              >
                {draft.bio.length}/{BIO_MAX_LENGTH}
              </span>
            </div>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              maxLength={BIO_MAX_LENGTH}
              placeholder="Qué estudias, tus horarios, qué te gusta de convivir…"
              defaultValue={text("bio")}
              aria-invalid={Boolean(errors.bio)}
              aria-describedby={errors.bio ? "bio-error" : "bio-hint"}
              className="mt-1.5 w-full rounded-[var(--radius)] border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
            <p id="bio-hint" className={`mt-1.5 ${hintClass}`}>
              Hasta {BIO_MAX_LENGTH} caracteres. Lo verán en tu perfil las personas
              compatibles contigo y tus matches. Déjalo vacío para borrarlo.
            </p>
            <FieldError id="bio-error" messages={errors.bio} />
          </div>

          <div>
            <label htmlFor="instagram_handle" className={labelClass}>
              Instagram{" "}
              <span className="font-normal text-[var(--muted)]">(opcional)</span>
            </label>
            <div className="mt-1.5 flex items-center rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] focus-within:ring-2 focus-within:ring-[var(--accent)]">
              <span
                aria-hidden="true"
                className="pl-3 text-sm font-semibold text-[var(--muted)]"
              >
                @
              </span>
              <input
                id="instagram_handle"
                name="instagram_handle"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={120}
                placeholder="tu.usuario"
                defaultValue={text("instagram_handle")}
                aria-invalid={Boolean(errors.instagram_handle)}
                aria-describedby={
                  errors.instagram_handle
                    ? "instagram_handle-error"
                    : "instagram_handle-hint"
                }
                className="w-full bg-transparent px-1.5 py-2.5 text-sm outline-none"
              />
            </div>
            <p id="instagram_handle-hint" className={`mt-1.5 ${hintClass}`}>
              Tu usuario o el enlace a tu perfil. Lo verán en «Ver perfil» las personas
              compatibles contigo y tus matches. Déjalo vacío para quitarlo.
            </p>
            <FieldError id="instagram_handle-error" messages={errors.instagram_handle} />
          </div>
        </Block>

        <Block icon="settings" title="Avisos">
          <div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="email_notifications_enabled"
                defaultChecked={values.email_notifications_enabled === "on"}
                aria-describedby={
                  errors.email_notifications_enabled
                    ? "email_notifications_enabled-error"
                    : undefined
                }
              />
              Quiero recibir avisos por email
            </label>
            <FieldError
              id="email_notifications_enabled-error"
              messages={errors.email_notifications_enabled}
            />
          </div>
        </Block>

        <FormError message={state.formError} />
        {state.success ? (
          <p
            role="status"
            className="pop-in flex items-center gap-2 text-sm font-medium text-[var(--success)]"
          >
            <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
            {state.success}
          </p>
        ) : null}
        <div className="sticky bottom-24 z-10 md:bottom-4">
          <SubmitButton label="Guardar cambios" pendingLabel="Guardando…" arrow />
        </div>
      </form>
    </div>
  );
}
