import { Sparkles } from "lucide-react";

const SUGGESTED_QUESTIONS = [
  "Is it safe to exercise outdoors right now?",
  "How should I protect children and older adults today?",
  "When should we wear an N95 mask and what are its limits?",
  "How can we keep indoor air cleaner during heavy smog?",
];

interface SuggestedQuestionsProps {
  disabled: boolean;
  onSelect: (question: string) => void;
}

export function SuggestedQuestions({
  disabled,
  onSelect,
}: SuggestedQuestionsProps) {
  return (
    <section aria-label="Suggested questions" className="space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
        <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
        <span>Suggested questions</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            className="rounded-xl border border-white/[0.08] bg-[#0b1120]/80 px-3.5 py-2 text-left text-xs text-slate-300 transition-all duration-200 hover:border-cyan-500/40 hover:bg-slate-800/80 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {question}
          </button>
        ))}
      </div>
    </section>
  );
}
