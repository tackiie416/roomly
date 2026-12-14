import { requireOnboardingStep } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileForm } from "@/components/onboarding/profile-form";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";

/**
 * Paso 1 del onboarding (`/bienvenida/perfil`). Solo para quien no tiene
 * perfil todavía (guard de 2.2); el formulario envía a
 * `submitOnboardingProfile`, que vuelve a comprobar el paso.
 */
export default async function OnboardingProfilePage() {
  await requireOnboardingStep("perfil");

  return (
    <main className="mx-auto flex min-h-[calc(100vh-65px)] max-w-md flex-col justify-center p-8">
      <Card className="flex flex-col gap-6">
        <div>
          <PageTitle title="Crea tu perfil" mascot="wave" eyebrow="Paso 1 de 2">
            Lo básico para empezar a encontrar compañeros compatibles.
          </PageTitle>
        </div>
        <ProfileForm />
      </Card>
      <div className="mt-4 self-center">
        <SignOutButton />
      </div>
    </main>
  );
}
