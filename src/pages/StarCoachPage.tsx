import { useState, type FormEvent } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Trash2,
} from "lucide-react";
import { HorizontalScoreBar, scoreTone } from "../components/Charts";
import {
  AnalysisLoadingCard,
  EmptyState,
  NoticeBanner,
  PageHeader,
  ScoreRing,
} from "../components/FeedbackUI";
import { analyzeStarApi } from "../lib/api";
import type { StarAnalysisResult, StarComponentAnalysis } from "../types/interview";

const STAR_GUIDE = [
  {
    letter: "S",
    title: "Situation",
    desc: "Set the context or background for your story in 1–2 concise sentences.",
  },
  {
    letter: "T",
    title: "Task",
    desc: "Explain your specific responsibility, goal, or challenge.",
  },
  {
    letter: "A",
    title: "Action",
    desc: "Detail the concrete steps you personally took to solve it.",
  },
  {
    letter: "R",
    title: "Result",
    desc: "Share the outcome, impact, or lesson learned — ideally measurable.",
  },
];

const SAMPLE_QUESTIONS = [
  "Tell me about a time you faced a difficult challenge in a group project and how you handled it.",
  "Describe a situation where you had to meet a tight deadline.",
  "Tell me about a time you made a mistake and what you learned from it.",
];

interface StarCoachPageProps {
  analyses: StarAnalysisResult[];
  onSaveAnalysis: (result: StarAnalysisResult) => void;
  onDeleteAnalysis: (id: string) => void;
}

function statusTextColor(status: StarComponentAnalysis["status"]): string {
  if (status === "Strong") return "text-emerald-700";
  if (status === "Partial") return "text-amber-700";
  return "text-rose-700";
}

function statusLetterBg(status: StarComponentAnalysis["status"]): string {
  if (status === "Strong") return "bg-emerald-600 text-white";
  if (status === "Partial") return "bg-amber-500 text-white";
  return "bg-rose-500 text-white";
}

export function StarCoachPage({
  analyses,
  onSaveAnalysis,
  onDeleteAnalysis,
}: StarCoachPageProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<StarAnalysisResult | null>(
    analyses[0] ?? null
  );
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    if (question.trim().length < 5) {
      setError("Please enter a behavioral interview question.");
      return;
    }
    if (answer.trim().length < 5) {
      setError("Please enter your answer to analyze with the STAR method.");
      return;
    }

    setLoading(true);
    try {
      const result = await analyzeStarApi({
        question: question.trim(),
        answer: answer.trim(),
      });
      onSaveAnalysis(result);
      setActiveResult(result);
      setSuccessNotice(`STAR breakdown complete — ${result.overallReadiness}% structure completeness.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyze this answer right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy to clipboard in this browser.");
    }
  };

  const starSections = activeResult
    ? [
        { letter: "S", label: "Situation", data: activeResult.situation },
        { letter: "T", label: "Task", data: activeResult.task },
        { letter: "A", label: "Action", data: activeResult.action },
        { letter: "R", label: "Result", data: activeResult.result },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="STAR Answer Coach"
        description="Structure behavioral interview stories without inventing fake experiences. Missing details are flagged clearly with bracketed placeholders for your own real facts."
      />

      {successNotice && (
        <NoticeBanner
          variant="success"
          message={successNotice}
          onDismiss={() => setSuccessNotice(null)}
        />
      )}

      {/* Framework Overview Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAR_GUIDE.map((item) => (
          <div
            key={item.letter}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1221] font-display text-xs font-bold text-white">
                {item.letter}
              </span>
              <span className="font-display text-sm font-semibold text-slate-900">
                {item.title}
              </span>
            </div>
            <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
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
            <label htmlFor="star-question" className="block text-sm font-semibold text-slate-900">
              Behavioral Interview Question
            </label>
            <textarea
              id="star-question"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Tell me about a time you solved a difficult problem..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="pt-1 space-y-1">
              <div className="text-xs text-slate-500">Sample prompts:</div>
              <div className="flex flex-col items-start gap-1">
                {SAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuestion(q);
                      setError(null);
                    }}
                    className="text-left text-xs text-indigo-600 hover:text-indigo-800 hover:underline font-medium"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="star-answer" className="block text-sm font-semibold text-slate-900">
              Your Story / Answer
            </label>
            <textarea
              id="star-answer"
              rows={7}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Share your real experience from university coursework, an internship, a student club, or work..."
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
                <span>Analyzing Answer...</span>
              </>
            ) : (
              <>
                <Award className="h-4 w-4" />
                <span>Analyze My Answer</span>
              </>
            )}
          </button>
        </form>

        {/* Results */}
        <div className="lg:col-span-7 space-y-6">
          {loading ? (
            <AnalysisLoadingCard
              title="Analyzing your story with STAR..."
              subtitle="Mapping your answer into Situation, Task, Action, and Result without fabricating personal details."
            />
          ) : !activeResult ? (
            <EmptyState
              icon={Award}
              title="Four-part STAR breakdown will appear here"
              description="Submit a behavioral story to see what you covered under Situation, Task, Action, and Result — plus a clean template with placeholders for missing facts."
            />
          ) : (
            <div className="space-y-5">
              {/* Summary Header Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-medium text-indigo-700">
                      STAR Structure Completeness
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {activeResult.question}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed pt-1">
                      {activeResult.missingOrWeakSummary}
                    </p>
                  </div>
                  <ScoreRing
                    score={activeResult.overallReadiness}
                    max={100}
                    size={96}
                    label="STAR %"
                  />
                </div>
                <HorizontalScoreBar
                  score={activeResult.overallReadiness}
                  max={100}
                  tone={scoreTone(activeResult.overallReadiness)}
                />
              </div>

              {/* Four Visual STAR Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {starSections.map(({ letter, label, data }) => (
                  <section
                    key={letter}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${statusLetterBg(
                            data.status
                          )}`}
                        >
                          {letter}
                        </span>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {label}
                        </h3>
                      </div>
                      <span className={`text-xs font-semibold ${statusTextColor(data.status)}`}>
                        {data.status}
                      </span>
                    </div>

                    <div className="space-y-3 text-sm flex-1">
                      <div>
                        <div className="text-[11.5px] font-semibold text-slate-500">
                          Included in your answer
                        </div>
                        <p className="mt-0.5 text-slate-800 leading-relaxed text-[13.5px]">
                          {data.extractedText}
                        </p>
                      </div>
                      <div>
                        <div className="text-[11.5px] font-semibold text-slate-500">
                          Coach feedback
                        </div>
                        <p className="mt-0.5 text-slate-600 text-xs leading-relaxed">
                          {data.feedback}
                        </p>
                      </div>
                      <div className="rounded-lg bg-indigo-50/60 border border-indigo-100 px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-indigo-900">
                          How to strengthen
                        </div>
                        <p className="mt-0.5 text-indigo-800 text-xs leading-relaxed">
                          {data.guidance}
                        </p>
                      </div>
                    </div>
                  </section>
                ))}
              </div>

              {/* Structured Template Card */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Improved Structured Template
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Bracketed placeholders mark details you should fill in with your own real story.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeResult.improvedSample)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors self-start sm:self-auto whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Template</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {activeResult.improvedSample}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Tips to sound more convincing
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {activeResult.convincingTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Measurable result ideas
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {activeResult.measurableResultIdeas.map((idea, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold shrink-0">•</span>
                          <span>{idea}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* History */}
          {analyses.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Recent STAR Analyses ({analyses.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {analyses.slice(0, 8).map((item) => {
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
                          {new Date(item.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </button>
                      <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums shrink-0">
                        {item.overallReadiness}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAnalysis(item.id);
                          if (activeResult?.id === item.id) {
                            setActiveResult(analyses.find((a) => a.id !== item.id) ?? null);
                          }
                        }}
                        aria-label="Delete STAR analysis"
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
