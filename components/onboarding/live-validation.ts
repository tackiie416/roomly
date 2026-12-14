"use client";

import { useEffect, type RefObject } from "react";

/**
 * Validación en tiempo real del onboarding y de las preferencias (sesión 111).
 *
 * Es una mejora progresiva: usa las reglas que ya llevan los campos
 * (`required`, `min`, `max`, `maxLength`, `type`) y los mensajes de
 * `data-msg-*`. Solo opina después de que la persona haya salido del campo
 * una vez (nada de errores mientras escribe por primera vez). La regla real
 * sigue siendo la del servidor (Zod y la base de datos): esto no sustituye a
 * ninguna, solo avisa antes y con un texto amable.
 *
 * Cada campo va dentro de un contenedor `[data-field]` con un
 * `<p class="field-live" id="<name>-live" aria-live="polite">`. El hook pone
 * `data-state="valid" | "invalid"` en el contenedor y el mensaje en ese
 * párrafo. Un mínimo y un máximo emparejados se marcan con
 * `data-pair-min="<name del mínimo>"` en el campo del máximo.
 */

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const DEFAULTS = {
  required: "Este campo es obligatorio.",
  min: "Este valor es demasiado bajo.",
  max: "Este valor es demasiado alto.",
  tooLong: "Es un poco largo: acórtalo, por favor.",
  format: "Revisa el formato.",
  pair: "El máximo no puede ser menor que el mínimo.",
};

function message(field: Field): string {
  const v = field.validity;
  const d = field.dataset;
  if (v.valueMissing) return d.msgMissing ?? DEFAULTS.required;
  if (v.rangeUnderflow) return d.msgMin ?? DEFAULTS.min;
  if (v.rangeOverflow) return d.msgMax ?? DEFAULTS.max;
  if (v.tooLong) return d.msgTooLong ?? DEFAULTS.tooLong;
  if (v.customError) return field.validationMessage || DEFAULTS.pair;
  return d.msgFormat ?? DEFAULTS.format;
}

function checkPair(form: HTMLFormElement, field: Field) {
  const minName = field.dataset.pairMin;
  if (!minName || !(field instanceof HTMLInputElement)) return;
  const min = form.elements.namedItem(minName);
  if (!(min instanceof HTMLInputElement)) return;
  const bad =
    min.value !== "" &&
    field.value !== "" &&
    (field.type === "number"
      ? Number(field.value) < Number(min.value)
      : field.value < min.value);
  field.setCustomValidity(bad ? (field.dataset.msgPair ?? DEFAULTS.pair) : "");
}

function render(form: HTMLFormElement, field: Field) {
  const box = field.closest<HTMLElement>("[data-field]");
  if (!box || !box.hasAttribute("data-touched")) return;
  checkPair(form, field);
  const live = box.querySelector<HTMLElement>(".field-live");
  // Un grupo de radios vale si cualquiera de sus opciones vale.
  const valid = field.checkValidity();
  const empty =
    !(
      field instanceof HTMLInputElement &&
      (field.type === "radio" || field.type === "checkbox")
    ) &&
    field.value === "" &&
    !field.required;
  box.dataset.state = valid ? (empty ? "" : "valid") : "invalid";
  if (live) live.textContent = valid ? "" : message(field);
}

export function useLiveValidation(formRef: RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const fieldOf = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement
        ? target
        : null;

    const onLeave = (event: Event) => {
      const field = fieldOf(event.target);
      const box = field?.closest<HTMLElement>("[data-field]");
      if (!field || !box) return;
      box.setAttribute("data-touched", "");
      render(form, field);
    };
    const onEdit = (event: Event) => {
      const field = fieldOf(event.target);
      if (!field) return;
      // Una opción elegida cuenta como «tocado» (radios y desplegables).
      if (field.type === "radio" || field instanceof HTMLSelectElement) {
        field.closest("[data-field]")?.setAttribute("data-touched", "");
      }
      render(form, field);
      // Si cambia el mínimo, se revisa también su máximo.
      for (const other of form.querySelectorAll<HTMLInputElement>(
        `[data-pair-min="${field.name}"]`
      )) {
        render(form, other);
      }
    };
    // Al intentar enviar, todos los campos cuentan como tocados.
    const onInvalid = (event: Event) => {
      const field = fieldOf(event.target);
      const box = field?.closest<HTMLElement>("[data-field]");
      if (!field || !box) return;
      box.setAttribute("data-touched", "");
      render(form, field);
    };

    form.addEventListener("focusout", onLeave);
    form.addEventListener("input", onEdit);
    form.addEventListener("change", onEdit);
    form.addEventListener("invalid", onInvalid, true);
    return () => {
      form.removeEventListener("focusout", onLeave);
      form.removeEventListener("input", onEdit);
      form.removeEventListener("change", onEdit);
      form.removeEventListener("invalid", onInvalid, true);
    };
  }, [formRef]);
}
