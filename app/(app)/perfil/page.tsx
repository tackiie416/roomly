import Link from "next/link";
import { requireOwnProfile } from "@/lib/auth/session";
import { ONBOARDING_PREFERENCES_PATH } from "@/lib/auth/destination";
import { ownProfileFormValues } from "@/lib/validation/own-profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { OwnProfileForm } from "@/components/profile/own-profile-form";
import { Notice } from "@/components/social/social-ui";
import { PageTitle } from "@/components/ui/page-title";

/**
 * Perfil propio (`/perfil`, Fase 2.4). Siempre el de la sesión: la ruta no
 * tiene ningún parámetro de perfil. El guard va en la página (no hay layout
 * que lo haga por ella): sin perfil → onboarding, cuenta eliminada →
 * `/cuenta-desactivada`, antes de renderizar nada. Con el onboarding sin
 * terminar se puede editar igualmente y se indica cómo completarlo.
 */
export default async function OwnProfilePage() {
  const state = await requireOwnProfile();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6 sm:p-8">
      <PageTitle title="Tu perfil" mascot="camera">
        Estos datos son tuyos y solo tú puedes cambiarlos.
      </PageTitle>
      {state.status === "incomplete" ? (
        <Notice icon="flag">
          Todavía no has terminado de configurar tu cuenta.{" "}
          <Link
            prefetch={false}
            href={ONBOARDING_PREFERENCES_PATH}
            className="font-semibold text-[var(--highlight)] underline"
          >
            Completa tus preferencias
          </Link>{" "}
          para empezar a buscar.
        </Notice>
      ) : null}
      <OwnProfileForm initialValues={ownProfileFormValues(state.profile)} />
      <div className="self-center">
        <SignOutButton />
      </div>
    </main>
  );
}
