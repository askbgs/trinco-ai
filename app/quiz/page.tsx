import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n/server";
import { QuizGame } from "@/components/quiz/quiz-game";
import { QUIZ } from "@/lib/quiz";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("quiz.title"), description: t("quiz.subtitle") };
}

export default async function QuizPage() {
  const { t } = await getTranslator();
  return (
    <div className="pt-16">
      <section className="bg-gradient-to-br from-teal-brand via-ocean-500 to-ocean-700 pb-28 pt-14 text-white">
        <div className="container-page">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t("quiz.title")}</h1>
          <p className="mt-3 max-w-xl text-white/85">{t("quiz.subtitle")}</p>
        </div>
      </section>
      <div className="container-page -mt-20">
        <QuizGame questions={QUIZ} />
      </div>
    </div>
  );
}
