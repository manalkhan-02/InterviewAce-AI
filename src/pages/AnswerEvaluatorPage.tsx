import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Loader2,
  Trash2,
} from "lucide-react";
import { HorizontalScoreBar, scoreLabelText, scoreTone } from "../components/Charts";
import {
  AnalysisLoadingCard,
  EmptyState,
  NoticeBanner,
  PageHeader,
  ScoreRing,
} from "../components/FeedbackUI";
import { evaluateAnswerApi } from "../lib/api";
import {
  JOB_ROLES,
  type AnswerEvaluationResult,
  type UserPreferences,
} from "../types/interview";

const SAMPLE_PROMPTS = [
  {
    role: "Frontend Developer",
    question: "What is the difference between HTML, CSS, and JavaScript?",
  },
  {
    role: "Data Analyst",
    question: "How would you handle missing or duplicate values in a dataset?",
  },
  {
    role: "General Entry-Level Position",
    question: "Why should we hire you for this role as a fresh graduate?",
  },
];

interface AnswerEvaluatorPageProps {
  preferences: UserPreferences;
  evaluations: AnswerEvaluationResult[];
  onSaveEvaluation: (result: AnswerEvaluationResult) => void;
  onDeleteEvaluation: (id: string) => void;
}

export function AnswerEvaluatorPage({
  preferences,
  evaluations,
  onSaveEvaluation,
  onDeleteEvaluation,
}: AnswerEvaluatorPageProps) {
  const [role, setRole] = useState(preferences.targetRole || "Software Developer");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<AnswerEvaluationResult | null>(
    evaluations[0] ?? null
  );
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    if (!role.trim()) {
      setError("Please enter a target job role.");
      return;
    }
    if (question.trim().length < 5) {
      setError("Please enter the interview question you are answering.");
      return;
    }
    if (answer.trim().length < 5) {
      setError("Please enter your answer so we can evaluate it fairly.");
      return;
    }

    setLoading(true);
    try {
      const result = await evaluateAnswerApi({
        role: role.trim(),
        question: question.trim(),
        answer: answer.trim(),
      });
      onSaveEvaluation(result);
      setActiveResult(result);
      setSuccessNotice(`Evaluation saved — overall score ${result.overallScore.toFixed(1)}/10.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to evaluate your answer right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyImproved = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy to clipboard in this browser.");
    }
  };

  const categoryRows = activeResult
    ? [
        { key: "Relevance", data: activeResult.categories.relevance },
        { key: "Clarity", data: activeResult.categories.clarity },
        { key: "Structure", data: activeResult.categories.structure },
        { key: "Technical Accuracy", data: activeResult.categories.technicalAccuracy },
        { key: "Completeness", data: activeResult.categories.completeness },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Answer Evaluator"
        description="Test any single interview answer against a consistent five-part rubric. Receive realistic scores, targeted feedback, and a stronger example response."
      />

      {successNotice && (
        <NoticeBanner
          variant="success"
          message={successNotice}
          onDismiss={() => setSuccessNotice(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-24"
        >
          {error && (
            <NoticeBanner
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="space-y-1.5">
            <label htmlFor="eval-role" className="block text-sm font-semibold text-slate-900">
              Job Role
            </label>
            <input
              id="eval-role"
              list="eval-role-options"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g., Frontend Developer"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <datalist id="eval-role-options">
              {JOB_ROLES.filter((r) => r !== "Other / Custom Role").map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="eval-question" className="block text-sm font-semibold text-slate-900">
              Interview Question
            </label>
            <textarea
              id="eval-question"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Paste or type the interview question..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="pt-1 space-y-1">
              <div className="text-xs text-slate-500">Try an example question:</div>
              <div className="flex flex-col items-start gap-1">
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.question}
                    type="button"
                    onClick={() => {
                      setRole(sample.role);
                      setQuestion(sample.question);
                      setError(null);
                    }}
                    className="text-left text-xs text-indigo-600 hover:text-indigo-800 hover:underline font-medium"
                  >
                    {sample.question}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="eval-answer" className="block text-sm font-semibold text-slate-900">
              Your Answer
            </label>
            <textarea
              id="eval-answer"
              rows={6}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your draft answer here..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Evaluating Answer...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" />
                <span>Evaluate Answer</span>
              </>
            )}
          </button>
        </form>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {loading ? (
            <AnalysisLoadingCard
              title="Scoring your answer against the rubric..."
              subtitle="Checking relevance, clarity, logical structure, technical accuracy, and completeness."
            />
          ) : !activeResult ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Ready to score your answer"
              description="Submit a question and draft answer to unlock a five-category rubric scorecard, strengths, missing points, and a stronger sample rewrite."
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              {/* Scorecard Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-slate-100">
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs text-slate-500">
                    {activeResult.role}
                    {" · "}
                    {new Date(activeResult.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {" · "}
                    <span className="font-semibold text-indigo-700">
                      {scoreLabelText(activeResult.overallScore, 10)}
                    </span>
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {activeResult.question}
                  </h2>
                </div>
                <ScoreRing score={activeResult.overallScore} max={10} size={96} />
              </div>

              {/* Rubric Grid */}
              <div className="space-y-4">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Scoring Rubric Breakdown
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {categoryRows.map(({ key, data }) => (
                    <div
                      key={key}
                      className="rounded-xl bg-slate-50/70 border border-slate-100 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-800">{key}</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {data.score}/10
                        </span>
                      </div>
                      <HorizontalScoreBar
                        score={data.score}
                        max={10}
                        tone={scoreTone(data.score, 10)}
                      />
                      <p className="text-xs text-slate-600 leading-relaxed">{data.feedback}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-emerald-900">What Worked Well</h3>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {activeResult.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-amber-900">
                    Weaknesses / Missing Points
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {activeResult.weaknesses.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Actionable Suggestions */}
              {activeResult.suggestions.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Specific Improvement Suggestions
                  </h3>
                  <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 leading-relaxed">
                    {activeResult.suggestions.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Stronger Rewrite */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Stronger Example Answer
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopyImproved(activeResult.improvedAnswer)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {activeResult.improvedAnswer}
                </p>
                <div className="pt-2.5 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800">Why this works better: </span>
                  {activeResult.whyBetter}
                </div>
              </div>
            </div>
          )}

          {/* History */}
          {evaluations.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Recent Evaluations ({evaluations.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {evaluations.slice(0, 8).map((item) => {
                  const selected = activeResult?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        selected ? "bg-indigo-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveResult(item)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.question}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.role}
                          {" · "}
                          {new Date(item.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </button>
                      <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums shrink-0">
                        {item.overallScore.toFixed(1)}/10
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteEvaluation(item.id);
                          if (activeResult?.id === item.id) {
                            setActiveResult(evaluations.find((e) => e.id !== item.id) ?? null);
                          }
                        }}
                        aria-label="Delete evaluation"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
