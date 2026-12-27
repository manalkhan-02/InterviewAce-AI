import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Printer,
} from "lucide-react";
import {
  HorizontalScoreBar,
  PerformanceRadarChart,
  scoreTextColor,
  scoreTone,
} from "../components/Charts";
import { EmptyState, PageHeader, ScoreRing } from "../components/FeedbackUI";
import type { CompletedInterviewSession, NavPageId } from "../types/interview";

interface PerformanceReportsPageProps {
  sessions: CompletedInterviewSession[];
  selectedSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNavigate: (page: NavPageId) => void;
}

export function PerformanceReportsPage({
  sessions,
  selectedSessionId,
  onSelectSession,
  onNavigate,
}: PerformanceReportsPageProps) {
  if (sessions.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={BarChart3}
          title="No performance reports yet"
          description="Complete a mock interview session to generate a full diagnostic report covering your score breakdown, strengths, weaknesses, and question-by-question feedback."
          actionLabel="Start Mock Interview"
          onAction={() => onNavigate("start-interview")}
        />
      </div>
    );
  }

  const session = sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];
  const { report, config } = session;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Performance Report"
          description="Detailed evaluation synthesized from your complete mock interview transcript."
          action={
            <>
              {sessions.length > 1 && (
                <select
                  aria-label="Select interview report"
                  value={session.id}
                  onChange={(e) => onSelectSession(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {sessions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.config.role} ·{" "}
                      {new Date(item.completedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      ({item.report.overallScore}/100)
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                <span>Print / PDF</span>
              </button>
            </>
          }
        />
      </div>

      {/* A. Executive Summary + Radar Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-indigo-700">
              {report.readinessLevel}
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-slate-900">
              {config.role}
            </h2>
            <p className="text-xs text-slate-500">
              {config.experienceLevel}
              {" · "}
              {config.interviewType}
              {" · "}
              {new Date(session.completedAt).toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              {" · "}
              {session.transcript.length} turns recorded
            </p>
            <p className="pt-2 text-sm text-slate-700 leading-relaxed">
              {report.executiveSummary}
            </p>
          </div>

          <div className="flex flex-row md:flex-col items-center gap-4 shrink-0 md:pl-8 md:border-l border-slate-100">
            <ScoreRing score={report.overallScore} max={100} size={114} strokeWidth={9} />
            <button
              type="button"
              onClick={() => onNavigate("improvement-plan")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap no-print"
            >
              <span>Improvement Plan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* B. Categories + Radar Chart */}
        <div className="pt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Performance Categories
            </h3>
            <div className="space-y-4">
              {report.categories.map((cat) => (
                <div
                  key={cat.name}
                  className="rounded-xl bg-slate-50/70 border border-slate-100 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{cat.name}</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${scoreTextColor(cat.score)}`}
                    >
                      {cat.score}/100
                    </span>
                  </div>
                  <HorizontalScoreBar
                    score={cat.score}
                    max={100}
                    tone={scoreTone(cat.score)}
                  />
                  <p className="text-xs text-slate-600 leading-relaxed">{cat.summary}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <PerformanceRadarChart categories={report.categories} />
          </div>
        </div>
      </section>

      {/* C. Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h3 className="font-display text-base font-bold text-emerald-900">
            Key Strengths
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {report.strengths.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-white p-6 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h3 className="font-display text-base font-bold text-amber-900">
            Areas for Improvement
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {report.weaknesses.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* D. Question-by-Question Review */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            Question-by-Question Review
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Key takeaways and ideal response approaches for every question in this interview.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {report.questionReviews.map((review, idx) => (
            <div key={`${review.questionNumber}-${idx}`} className="p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-600">
                  Question {review.questionNumber}
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${scoreTextColor(review.score, 10)}`}
                >
                  {review.score}/10
                </span>
              </div>
              <h4 className="font-display text-sm sm:text-[15px] font-semibold text-slate-900">
                {review.question}
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-800">Answer summary: </span>
                {review.answerSummary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 leading-relaxed">
                  <div className="font-semibold text-slate-900 mb-1">Key Takeaway</div>
                  {review.keyTakeaway}
                </div>
                <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-4 text-xs text-slate-700 leading-relaxed">
                  <div className="font-semibold text-indigo-900 mb-1">Ideal Approach</div>
                  {review.idealApproach}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
