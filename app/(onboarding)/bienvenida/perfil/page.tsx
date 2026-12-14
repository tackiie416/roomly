import { requireOnboardingStep } from "@/lib/auth/session";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { ProfileForm } from "@/components/onboarding/profile-form";

/**
 * Paso 1 del onboarding (`/bienvenida/perfil`). Solo para quien no tiene
 * perfil todavía (guard de 2.2); el formulario envía a
 * `submitOnboardingProfile`, que vuelve a comprobar el paso. Sesión 111:
 * dentro del marco guiado del onboarding (`OnboardingShell`).
 */
export default async function OnboardingProfilePage() {
  await requireOnboardingStep("perfil");

  return (
    <OnboardingShell
      step={0}
      title="Crea tu perfil"
      mascot="wave"
      description="Lo básico para empezar a encontrar compañeros compatibles. Te lleva menos de un minuto."
    >
      <ProfileForm />
    </OnboardingShell>
  );
}
