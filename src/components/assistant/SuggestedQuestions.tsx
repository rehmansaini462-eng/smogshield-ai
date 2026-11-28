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
    <section aria-label="Suggested questions" className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
        <span>Suggested questions</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-left text-xs text-slate-300 transition-colors hover:border-teal-500/40 hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            {question}
          </button>
        ))}
      </div>
    </section>
  );
}
