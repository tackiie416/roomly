"use client";

import { useActionState, useRef } from "react";
import {
  submitOnboardingProfile,
  type OnboardingFormState,
} from "@/app/actions/onboarding";
import { Input } from "@/components/ui/input";
import { latestBirthDateForAge } from "@/lib/validation/common";
import { MINIMUM_AGE_YEARS } from "@/lib/validation/profile";
import { Icon, type IconName } from "@/components/ui/icon";
import {
  FieldError,
  FieldOk,
  FormError,
  LiveMessage,
  SubmitButton,
  hintClass,
  labelClass,
} from "./form-controls";
import { useLiveValidation } from "./live-validation";

/**
 * Paso 1 del onboarding. Formulario HTML + Server Action: funciona también
 * sin JavaScript. Los radios de `seeking_status` NO tienen ninguna opción
 * preseleccionada (decisión de producto: la elección tiene que ser explícita);
 * solo se marcan al volver con errores, con lo que el usuario ya eligió.
 *
 * Sesión 111: validación en tiempo real (`useLiveValidation`, mejora
 * progresiva) y las tres opciones como tarjetas con icono.
 */

export const SEEKING_STATUS_OPTIONS = [
  { value: "looking_for_room", label: "Busco habitación" },
  {
    value: "has_room_looking_for_roommate",
    label: "Tengo habitación y busco compañeros",
  },
  { value: "flexible", label: "Estoy abierto a las dos cosas" },
] as const;

export const SEEKING_ICONS: Record<
  (typeof SEEKING_STATUS_OPTIONS)[number]["value"],
  IconName
> = {
  looking_for_room: "search",
  has_room_looking_for_roommate: "key",
  flexible: "users",
};

const initialState: OnboardingFormState = {};

export function ProfileForm() {
  const [state, action] = useActionState(submitOnboardingProfile, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  useLiveValidation(formRef);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const text = (key: string) =>
    typeof values[key] === "string" ? (values[key] as string) : "";

  return (
    // `key`: React vacía el formulario tras la acción; así se vuelve a montar
    // con lo que el usuario había escrito cuando hay errores.
    <form
      ref={formRef}
      key={JSON.stringify(values)}
      action={action}
      className="flex flex-col gap-6"
    >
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
          placeholder="Cómo quieres que te llamen"
          data-msg-missing="Dinos cómo te llamas para empezar."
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
          defaultValue={text("date_of_birth")}
          aria-invalid={Boolean(errors.date_of_birth)}
          data-msg-missing="Necesitamos tu fecha de nacimiento (no se muestra a nadie)."
          data-msg-max="Para usar Roomly tienes que tener al menos 18 años."
          data-msg-format="Esa fecha no parece válida."
          aria-describedby={
            errors.date_of_birth
              ? "date_of_birth-error date_of_birth-live"
              : "date_of_birth-hint date_of_birth-live"
          }
          className="mt-1.5 pr-10"
        />
        <FieldOk />
        <p id="date_of_birth-hint" className={`mt-1.5 ${hintClass}`}>
          Tienes que tener al menos 18 años. No se muestra en tu perfil.
        </p>
        <LiveMessage name="date_of_birth" />
        <FieldError id="date_of_birth-error" messages={errors.date_of_birth} />
      </div>

      <fieldset
        data-field
        aria-invalid={Boolean(errors.seeking_status)}
        aria-describedby={
          errors.seeking_status
            ? "seeking_status-error seeking_status-live"
            : "seeking_status-live"
        }
      >
        <legend className={labelClass}>¿Qué estás buscando?</legend>
        <div className="mt-2 grid gap-2.5">
          {SEEKING_STATUS_OPTIONS.map((option) => (
            <label key={option.value} className="choice text-sm font-medium">
              <span className="choice-icon" aria-hidden="true">
                <Icon name={SEEKING_ICONS[option.value]} className="h-5 w-5" />
              </span>
              <span className="flex-1">{option.label}</span>
              <input
                type="radio"
                name="seeking_status"
                value={option.value}
                required
                data-msg-missing="Elige una opción: así sabemos qué enseñarte."
                defaultChecked={values.seeking_status === option.value}
              />
            </label>
          ))}
        </div>
        <LiveMessage name="seeking_status" />
        <FieldError id="seeking_status-error" messages={errors.seeking_status} />
      </fieldset>

      <FormError message={state.formError} />
      <SubmitButton label="Continuar" pendingLabel="Guardando…" arrow />
    </form>
  );
}
