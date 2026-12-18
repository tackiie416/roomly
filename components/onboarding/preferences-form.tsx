"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";
import { submitOnboardingPreferences } from "@/app/actions/onboarding";
import type { PreferencesFormState } from "@/lib/validation/preferences-form";
import { Input } from "@/components/ui/input";
import { todayUtc } from "@/lib/validation/common";
import { NeighborhoodPicker } from "./neighborhood-picker";
import { NeighborhoodsAttribution } from "@/components/rooms/neighborhoods-attribution";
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
import { BudgetSlider } from "./budget-slider";

/**
 * Formulario de preferencias de vivienda: paso 2 del onboarding (por
 * defecto) y `/preferencias` (Fase 2.5, con otra acción y texto). Ciudad
 * obligatoria salvo `cityRequired={false}`; el resto, opcional y sin techos
 * (solo mínimos ≥ 0 y mínimo ≤ máximo, como en la base de datos). Universidad
 * y barrios se filtran por la ciudad elegida; la coherencia real la comprueban
 * el servidor y los triggers de la base de datos. Junto a los barrios va su
 * atribución (CC BY 4.0, sesión 69), también sin JavaScript.
 *
 * Sesión 111: tres bloques («Dónde», «Presupuesto y fechas», «Con quién»),
 * validación en tiempo real (`useLiveValidation`, mejora progresiva, con
 * mínimo ≤ máximo) y euros dentro del campo. Mismos nombres, reglas y
 * acciones que antes.
 */

function Section({
  icon,
  title,
  hint,
  children,
  className = "",
}: {
  icon: IconName;
  title: string;
  hint: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`form-section flex flex-col gap-5 ${className}`}>
      <header className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)]"
        >
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          <p className={hintClass}>{hint}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

type Option = { id: string; name: string };
type CityScopedOption = Option & { city_id: string | null };

export type PreferencesInitialValues = Record<string, string | string[]>;

const selectClass =
  "mt-1.5 w-full rounded-[var(--radius)] border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

const initialState: PreferencesFormState = {};

type PreferencesAction = (
  state: PreferencesFormState,
  formData: FormData
) => Promise<PreferencesFormState>;

export function PreferencesForm({
  cities,
  universities,
  neighborhoods,
  initialValues,
  submitAction = submitOnboardingPreferences,
  submitLabel = "Terminar",
  cityRequired = true,
  wide = false,
}: {
  cities: Option[];
  universities: CityScopedOption[];
  neighborhoods: CityScopedOption[];
  initialValues: PreferencesInitialValues;
  submitAction?: PreferencesAction;
  submitLabel?: string;
  /** El `required` del navegador; la regla real la aplica el servidor. */
  cityRequired?: boolean;
  /** Sesión 116: en `/preferencias`, bloques en dos columnas desde `lg`. */
  wide?: boolean;
}) {
  const [state, action] = useActionState(submitAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  useLiveValidation(formRef);
  const values = state.values ?? initialValues;
  const errors = state.fieldErrors ?? {};
  const text = (key: string) =>
    typeof values[key] === "string" ? (values[key] as string) : "";
  const list = (key: string) =>
    Array.isArray(values[key]) ? (values[key] as string[]) : [];

  const [cityId, setCityId] = useState(text("city_id"));
  const cityUniversities = universities.filter(
    (university) => university.city_id === null || university.city_id === cityId
  );
  const cityNeighborhoods = neighborhoods.filter(
    (neighborhood) => neighborhood.city_id === cityId
  );

  const full = wide ? "lg:col-span-2" : "";
  const described = (key: string) => (errors[key] ? `${key}-error` : undefined);
  const describedLive = (key: string) =>
    [errors[key] ? `${key}-error` : null, `${key}-live`].filter(Boolean).join(" ");

  const numberField = (
    name: string,
    label: string,
    options: { unit?: string; pairMin?: string; pairMessage?: string } = {}
  ) => (
    <div className="min-w-0 flex-1" data-field>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <div className={options.unit ? "with-unit mt-1.5" : "mt-1.5"}>
        <Input
          id={name}
          name={name}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          defaultValue={text(name)}
          data-msg-min="No puede ser negativo."
          data-msg-format="Escribe un número entero."
          data-pair-min={options.pairMin}
          data-msg-pair={options.pairMessage}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={describedLive(name)}
        />
        {options.unit ? (
          <span className="unit" aria-hidden="true">
            {options.unit}
          </span>
        ) : null}
      </div>
      <LiveMessage name={name} />
      <FieldError id={`${name}-error`} messages={errors[name]} />
    </div>
  );

  // UX-3: el calendario no ofrece días pasados (también sin JavaScript). La
  // regla real la aplica el servidor (`checkRanges`). `today` puede diferir
  // entre el servidor y el navegador cerca de medianoche UTC: de ahí
  // `suppressHydrationWarning` en el input.
  const today = todayUtc();

  const dateField = (name: string, label: string, pairMin?: string) => (
    <div className="min-w-0 flex-1" data-field>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <Input
        id={name}
        name={name}
        type="date"
        min={today}
        suppressHydrationWarning
        defaultValue={text(name)}
        data-msg-min="Elige una fecha a partir de hoy."
        data-msg-format="Esa fecha no parece válida."
        data-pair-min={pairMin}
        data-msg-pair={
          pairMin ? "La salida tiene que ser después de la entrada." : undefined
        }
        aria-invalid={Boolean(errors[name])}
        aria-describedby={describedLive(name)}
        className="mt-1.5"
      />
      <LiveMessage name={name} />
      <FieldError id={`${name}-error`} messages={errors[name]} />
    </div>
  );

  return (
    <form
      ref={formRef}
      key={JSON.stringify(state.values ?? null)}
      action={action}
      className={wide ? "grid gap-5 lg:grid-cols-2" : "flex flex-col gap-5"}
    >
      <Section icon="pin" title="Dónde" hint="La ciudad es lo único obligatorio.">
        <div data-field>
          <label htmlFor="city_id" className={labelClass}>
            Ciudad
          </label>
          <select
            id="city_id"
            name="city_id"
            required={cityRequired}
            defaultValue={cityId}
            onChange={(event) => setCityId(event.target.value)}
            data-msg-missing="Elige tu ciudad para ver habitaciones y personas de allí."
            aria-invalid={Boolean(errors.city_id)}
            aria-describedby={describedLive("city_id")}
            className={selectClass}
          >
            <option value="">Elige una ciudad</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          <LiveMessage name="city_id" />
          <FieldError id="city_id-error" messages={errors.city_id} />
        </div>

        <div>
          <label htmlFor="university_id" className={labelClass}>
            Universidad <span className={hintClass}>(opcional)</span>
          </label>
          <select
            key={`university-${cityId}`}
            id="university_id"
            name="university_id"
            defaultValue={
              cityUniversities.some((u) => u.id === text("university_id"))
                ? text("university_id")
                : ""
            }
            aria-invalid={Boolean(errors.university_id)}
            aria-describedby={described("university_id")}
            className={selectClass}
          >
            <option value="">Sin universidad</option>
            {cityUniversities.map((university) => (
              <option key={university.id} value={university.id}>
                {university.name}
              </option>
            ))}
          </select>
          <FieldError id="university_id-error" messages={errors.university_id} />
        </div>

        <div data-field>
          <label htmlFor="field_of_study" className={labelClass}>
            Estudios <span className={hintClass}>(opcional)</span>
          </label>
          <Input
            id="field_of_study"
            name="field_of_study"
            maxLength={120}
            placeholder="Por ejemplo, Arquitectura"
            data-msg-too-long="Máximo 120 caracteres."
            defaultValue={text("field_of_study")}
            aria-invalid={Boolean(errors.field_of_study)}
            aria-describedby={`${described("field_of_study") ?? "field_of_study-hint"} field_of_study-live`}
            className="mt-1.5 pr-10"
          />
          <FieldOk />
          <p id="field_of_study-hint" className={`mt-1 ${hintClass}`}>
            Lo verán en tu perfil las personas compatibles contigo y tus matches.
          </p>
          <LiveMessage name="field_of_study" />
          <FieldError id="field_of_study-error" messages={errors.field_of_study} />
        </div>
      </Section>

      <Section
        icon="euro"
        title="Presupuesto y fechas"
        hint="Opcional: afina qué habitaciones y personas te encajan."
      >
        <fieldset>
          <legend className={labelClass}>
            Presupuesto al mes <span className={hintClass}>(opcional)</span>
          </legend>
          <div className="mt-1 flex gap-3">
            {numberField("budget_min", "Mínimo", { unit: "€" })}
            {numberField("budget_max", "Máximo", {
              unit: "€",
              pairMin: "budget_min",
              pairMessage: "El máximo no puede ser menor que el mínimo.",
            })}
          </div>
          <BudgetSlider />
        </fieldset>

        <fieldset>
          <legend className={labelClass}>
            Fechas <span className={hintClass}>(opcional)</span>
          </legend>
          <div className="mt-1 flex gap-3">
            {dateField("move_in_date", "Entrada")}
            {dateField("move_out_date", "Salida", "move_in_date")}
          </div>
        </fieldset>
      </Section>

      <Section
        icon="compass"
        title="Zonas"
        hint="Marca los barrios que te gustan."
        className={full}
      >
        <fieldset
          key={`neighborhoods-${cityId}`}
          aria-describedby={described("preferred_neighborhood_ids")}
        >
          <legend className={labelClass}>
            Barrios que prefieres <span className={hintClass}>(opcional)</span>
          </legend>
          {cityNeighborhoods.length === 0 ? (
            <p className={`mt-1 ${hintClass}`}>
              {cityId
                ? "Todavía no hay barrios para esta ciudad."
                : "Elige primero una ciudad."}
            </p>
          ) : (
            <NeighborhoodPicker
              neighborhoods={cityNeighborhoods}
              defaultSelected={list("preferred_neighborhood_ids")}
            />
          )}
          <NeighborhoodsAttribution />
          <FieldError
            id="preferred_neighborhood_ids-error"
            messages={errors.preferred_neighborhood_ids}
          />
        </fieldset>
      </Section>

      <Section
        icon="users"
        title="Con quién"
        hint="Cuántas personas te gustaría tener en casa."
        className={full}
      >
        <fieldset>
          <legend className={labelClass}>
            Número de compañeros <span className={hintClass}>(opcional)</span>
          </legend>
          <div className="mt-1 flex gap-3">
            {numberField("roommates_wanted_min", "Mínimo")}
            {numberField("roommates_wanted_max", "Máximo", {
              pairMin: "roommates_wanted_min",
              pairMessage: "El máximo no puede ser menor que el mínimo.",
            })}
          </div>
        </fieldset>
      </Section>

      <div className={`flex flex-col gap-5 ${full}`}>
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
        <SubmitButton label={submitLabel} pendingLabel="Guardando…" arrow />
      </div>
    </form>
  );
}
