"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Trophy, XCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { QuizQuestion } from "@/lib/quiz";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const BEST_KEY = "trinco_quiz_best";

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function QuizGame({ questions }: { questions: QuizQuestion[] }) {
  const { t, locale } = useI18n();
  const [started, setStarted] = useState(false);
  const [order, setOrder] = useState<QuizQuestion[]>(questions);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState<number | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem(BEST_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read persisted best score once
      if (v) setBest(Number(v));
    } catch {
      /* ignore */
    }
  }, []);

  const q = order[idx];
  const total = order.length;
  const progress = useMemo(() => ((idx + (picked !== null ? 1 : 0)) / total) * 100, [idx, picked, total]);

  function start() {
    setOrder(shuffle(questions));
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    setStarted(true);
  }

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (idx + 1 >= total) {
      setDone(true);
      const final = score;
      if (best === null || final > best) {
        setBest(final);
        try {
          localStorage.setItem(BEST_KEY, String(final));
        } catch {
          /* ignore */
        }
      }
      fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "quiz.complete", path: "/quiz" }) }).catch(() => undefined);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl bg-white p-6 shadow-lift ring-1 ring-navy/5 sm:p-10">
      {!started ? (
        <div className="py-6 text-center">
          <Trophy className="mx-auto size-14 text-sun" />
          <p className="mt-4 text-lg font-medium">{t("quiz.subtitle")}</p>
          {best !== null && <p className="mt-2 text-sm text-navy/55">{t("quiz.best", { best: `${best}/${total}` })}</p>}
          <Button size="lg" className="mt-8" onClick={start}>{t("quiz.start")}</Button>
        </div>
      ) : done ? (
        <div className="py-6 text-center" aria-live="polite">
          <Trophy className="mx-auto size-16 text-sun" />
          <p className="mt-4 font-display text-4xl font-semibold">{t("quiz.score", { score, total })}</p>
          {best !== null && <p className="mt-2 text-sm text-navy/55">{t("quiz.best", { best: `${best}/${total}` })}</p>}
          <Button size="lg" className="mt-8" onClick={start}><RotateCcw /> {t("quiz.again")}</Button>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-navy/50">
              <span>{t("quiz.question", { n: idx + 1, total })}</span>
              <span>{score} ✓</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy/5"><div className="h-full rounded-full bg-gradient-to-r from-teal-brand to-ocean-500 transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
          <h2 className="text-xl font-semibold leading-snug sm:text-2xl" lang={locale}>{q.q[locale]}</h2>
          <div className="mt-6 grid gap-3">
            {q.options.map((o, i) => {
              const isCorrect = i === q.answer;
              const isPicked = i === picked;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(i)}
                  disabled={picked !== null}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl p-4 text-left font-medium ring-1 transition",
                    picked === null && "ring-navy/10 hover:bg-ocean-50 hover:ring-ocean-500/30",
                    picked !== null && isCorrect && "bg-emerald-50 text-emerald-900 ring-emerald-500/40",
                    picked !== null && isPicked && !isCorrect && "bg-red-50 text-red-900 ring-red-500/40",
                    picked !== null && !isPicked && !isCorrect && "opacity-60 ring-navy/10",
                  )}
                >
                  <span>{o[locale]}</span>
                  {picked !== null && isCorrect && <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />}
                  {picked !== null && isPicked && !isCorrect && <XCircle className="size-5 shrink-0 text-red-600" />}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="mt-6 rounded-2xl bg-sand-50 p-4" aria-live="polite">
              <p className={cn("font-semibold", picked === q.answer ? "text-emerald-700" : "text-red-700")}>{picked === q.answer ? t("quiz.correct") : t("quiz.incorrect")}</p>
              <p className="mt-1 text-sm text-navy/70">{q.explain[locale]}</p>
              <Button className="mt-4" onClick={next}>{idx + 1 >= total ? t("quiz.finish") : t("quiz.next")}</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
