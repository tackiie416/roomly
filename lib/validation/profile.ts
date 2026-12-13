import { z } from "zod";
import type { SeekingStatus } from "@/types/database";
import {
  charLength,
  isoDateSchema,
  latestBirthDateForAge,
  optionalTextSchema,
  todayUtc,
} from "@/lib/validation/common";

/**
 * Esquemas de entrada del perfil propio (Fase 2.1).
 *
 * Reflejan el contrato real de la base de datos: los CHECKs de
 * `20260929120000_phase2_data_hardening.sql` y `chk_min_age`, y el GRANT de
 * `authenticated` sobre `profiles`. Solo admiten los campos que el usuario
 * puede escribir: `id`, `role`, `deleted_at`, timestamps,
 * `onboarding_completed_at` (lo fija el servidor) y `avatar_url` (la foto
 * está fuera de Fase 2) se rechazan como claves desconocidas.
 */

export const MINIMUM_AGE_YEARS = 18;

/** Valores del enum `seeking_status` de la base de datos, en el mismo orden. */
export const SEEKING_STATUS_VALUES = [
  "looking_for_room",
  "has_room_looking_for_roommate",
  "flexible",
] as const satisfies readonly SeekingStatus[];

const unknownKeyError = (issue: { code?: string; keys?: string[] }) =>
  issue.code === "unrecognized_keys"
    ? `Campo no permitido: ${(issue.keys ?? []).join(", ")}`
    : undefined;

/** `trim`, espacios internos colapsados, 1–100 caracteres (`chk_profiles_full_name`). */
export const fullNameSchema = z
  .string({ error: "Introduce tu nombre" })
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .refine((value) => charLength(value) >= 1, { error: "Introduce tu nombre" })
  .refine((value) => charLength(value) <= 100, {
    error: "El nombre admite como máximo 100 caracteres",
  });

/**
 * Fecha ISO real, no futura y con al menos 18 años, calculado con el día
 * actual en UTC como `chk_min_age` (`current_date - interval '18 years'`).
 */
export const dateOfBirthSchema = isoDateSchema
  .refine((value) => value <= todayUtc(), {
    error: "La fecha de nacimiento no puede ser futura",
  })
  .refine((value) => value <= latestBirthDateForAge(MINIMUM_AGE_YEARS), {
    error: `Tienes que tener al menos ${MINIMUM_AGE_YEARS} años`,
  });

/**
 * Sin valor por defecto a propósito: el default `flexible` de la base de
 * datos no cuenta como elección del usuario. Crear un perfil exige enviarlo
 * explícitamente, y la UI de 2.3 no debe preseleccionarlo.
 */
export const seekingStatusSchema = z.enum(SEEKING_STATUS_VALUES, {
  error: "Elige qué estás buscando",
});

export const bioSchema = optionalTextSchema(500, "La descripción");

/** Formato de usuario de Instagram (el mismo CHECK que la base de datos). */
export const INSTAGRAM_HANDLE_PATTERN = /^[a-z0-9._]{1,30}$/;

/**
 * Instagram (sesión 105), opcional. Acepta «usuario», «@usuario» o el enlace
 * a su perfil, y guarda solo el usuario en minúsculas. Vacío → `null`.
 */
export const instagramHandleSchema = z
  .string({ error: "Instagram debe ser texto" })
  .nullable()
  .transform((value) => {
    if (value === null) return null;
    let handle = value.trim();
    const link = handle.match(
      /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)\/?(?:[?#].*)?$/i
    );
    if (link) handle = link[1];
    handle = handle.replace(/^@/, "").toLowerCase();
    return handle === "" ? null : handle;
  })
  .refine((value) => value === null || INSTAGRAM_HANDLE_PATTERN.test(value), {
    error:
      "Escribe tu usuario de Instagram: letras, números, puntos o guiones bajos (máximo 30)",
  });

export const profileCreateSchema = z.strictObject(
  {
    full_name: fullNameSchema,
    date_of_birth: dateOfBirthSchema,
    seeking_status: seekingStatusSchema,
    bio: bioSchema.optional(),
  },
  { error: unknownKeyError }
);

/** Aviso por email (columna `email_notifications_enabled`, `NOT NULL`). */
export const emailNotificationsSchema = z.boolean({
  error: "Indica si quieres recibir avisos por email",
});

/**
 * Edición del perfil propio (`/perfil`, Fase 2.4). `seeking_status` y
 * `email_notifications_enabled` no admiten `null` (columnas `NOT NULL`).
 */
export const profileUpdateSchema = z
  .strictObject(
    {
      full_name: fullNameSchema.optional(),
      date_of_birth: dateOfBirthSchema.optional(),
      seeking_status: seekingStatusSchema.optional(),
      bio: bioSchema.optional(),
      instagram_handle: instagramHandleSchema.optional(),
      email_notifications_enabled: emailNotificationsSchema.optional(),
    },
    { error: unknownKeyError }
  )
  .refine((value) => Object.keys(value).length > 0, {
    error: "No hay ningún cambio que guardar",
  });

/**
 * Ajustes (`/ajustes`, Fase 2.6): solo el aviso por email. Estricto: desde
 * los ajustes no se puede cambiar ningún otro campo del perfil (el nombre, la
 * fecha, etc. se editan en `/perfil`).
 */
export const notificationSettingsSchema = z.strictObject(
  { email_notifications_enabled: emailNotificationsSchema },
  { error: unknownKeyError }
);

export type ProfileCreateInput = z.output<typeof profileCreateSchema>;
export type ProfileUpdateInput = z.output<typeof profileUpdateSchema>;
