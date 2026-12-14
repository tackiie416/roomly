import { Icon } from "@/components/ui/icon";
import Link from "next/link";
import { OWN_PROFILE_PATH, requireQuestionnaire } from "@/lib/auth/session";
import { EXPLORE_PATH, TEST_PATH } from "@/lib/auth/destination";
import { getCurrentQuestionnaire } from "@/lib/matching/questionnaire";
import { QuestionnaireForm } from "@/components/questionnaire/questionnaire-form";
import { Mascot } from "@/components/brand/mascot";

/**
 * Test de compatibilidad (`/test`, Fase 3.5). Guard en la propia página
 * (onboarding completo; si no, a donde toque). Nunca redirige según el estado
 * del test: se abre sin test, con un borrador, desactualizado o completado
 * (para editarlo). El estado lo da `questionnaireStatus` a través del
 * servicio, leyendo la fila propia con el cliente del usuario. Si el test se
 * actualizó (`outdated`), se avisa y se rellenan las respuestas cuyas
 * preguntas siguen existiendo.
 *
 * Sesión 104: cabecera de estilo app con la mascota estudiando. Sesión 106: a
 * pantalla completa, una pregunta por pantalla (`QuestionnaireForm`).
 */
export default async function TestPage() {
  const questionnaire = await requireQuestionnaire(TEST_PATH);
  const definition = getCurrentQuestionnaire();
  const initialValues = Object.fromEntries(
    Object.entries(questionnaire.answers).map(([id, value]) => [id, String(value)])
  );
  const answered = Object.keys(questionnaire.answers).length;
  const total = definition.questions.length;

  const intro = (
    <div className="flex flex-col gap-5">
      <header className="relative overflow-hidden rounded-[var(--radius-lg)] bg-[var(--brand-dark)] p-6 pr-28 text-white sm:p-8 sm:pr-40">
        <Mascot
          variant="study"
          className="float absolute -right-2 bottom-0 h-28 w-28 sm:h-36 sm:w-36"
        />
        <p className="text-xs font-extrabold tracking-widest text-[var(--highlight)] uppercase">
          Tu forma de vivir
        </p>
        <h1 className="display mt-2 text-4xl sm:text-5xl">Test de convivencia</h1>
        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
            <Icon name="calendar" className="h-3.5 w-3.5" />
            Unos minutos
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
            <Icon name="help" className="h-3.5 w-3.5" />
            {total} preguntas
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
            <Icon name="sparkles" className="h-3.5 w-3.5" />
            Sin respuestas buenas ni malas
          </li>
        </ul>
      </header>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 text-sm text-[var(--muted)]">
        <p>
          Contesta según cómo eres, no según lo que crees que se espera. Con tus
          respuestas calculamos una compatibilidad orientativa, que no garantiza cómo irá
          la convivencia. Las demás personas no ven tus respuestas: solo un porcentaje y
          frases generales sobre en qué coincidís o en qué podéis diferir.
        </p>
        <p className="mt-2">
          Una pregunta por pantalla: desliza hacia abajo para pasar. Puedes guardar a
          medias y seguir más tarde. En las escalas del 1 al 5 solo se nombran los
          extremos: elige el número que más se acerque a ti. Si aún no vives en el piso,
          responde pensando en cómo vivirás allí.
        </p>
      </div>

      {questionnaire.status === "outdated" ? (
        <p
          role="status"
          className="rounded-[var(--radius-lg)] bg-[var(--surface)] p-4 text-sm font-semibold"
        >
          Hemos actualizado el test. Conservamos las respuestas que siguen valiendo;
          responde las preguntas nuevas para volver a ver tus compañeros compatibles.
        </p>
      ) : null}
      {questionnaire.status === "draft" ? (
        <p className="text-sm font-semibold text-[var(--muted)]">
          Llevas {answered} de {total} preguntas. Puedes guardar y seguir más tarde.
        </p>
      ) : null}
      {questionnaire.status === "completed" ? (
        <p className="text-sm text-[var(--muted)]">
          Ya has completado el test. Puedes cambiar tus respuestas cuando quieras o{" "}
          <Link href={EXPLORE_PATH} className="font-semibold underline">
            ver tus compañeros compatibles
          </Link>
          .
        </p>
      ) : null}
    </div>
  );

  return (
    <main className="min-h-[100svh]">
      <QuestionnaireForm
        questions={definition.questions}
        initialValues={initialValues}
        intro={intro}
        exitHref={questionnaire.status === "completed" ? EXPLORE_PATH : OWN_PROFILE_PATH}
        submitLabel={
          questionnaire.status === "completed" ? "Guardar cambios" : "Guardar respuestas"
        }
      />
    </main>
  );
}
