import { useState } from "react";
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  PlayCircle,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { ScoreTrendChart, scoreLabelText, scoreTextColor } from "../components/Charts";
import { EmptyState } from "../components/FeedbackUI";
import type {
  ActiveInterviewSession,
  AnswerEvaluationResult,
  CompletedInterviewSession,
  NavPageId,
  StarAnalysisResult,
  UserPreferences,
} from "../types/interview";

const BANNER_SRC = "/src/assets/images/coach_workspace_banner_1798372878333.jpg";

interface DashboardPageProps {
  preferences: UserPreferences;
  activeSession: ActiveInterviewSession | null;
  completedSessions: CompletedInterviewSession[];
  evaluations: AnswerEvaluationResult[];
  starAnalyses: StarAnalysisResult[];
  completedPlanIds: string[];
  onNavigate: (page: NavPageId) => void;
  onOpenReport: (sessionId: string) => void;
}

export function DashboardPage({
  preferences,
  activeSession,
  completedSessions,
  evaluations,
  starAnalyses,
  completedPlanIds,
  onNavigate,
  onOpenReport,
}: DashboardPageProps) {
  const [bannerFailed, setBannerFailed] = useState(false);

  const totalCompleted = completedSessions.length;
  const averageScore =
    totalCompleted > 0
      ? Math.round(
          completedSessions.reduce((sum, s) => sum + s.report.overallScore, 0) / totalCompleted
        )
      : null;
  const bestScore =
    totalCompleted > 0
      ? Math.max(...completedSessions.map((s) => s.report.overallScore))
      : null;
  const practiceChecks = evaluations.length + starAnalyses.length;

  const latestReport = completedSessions[0]?.report ?? null;
  const totalPlanItems = latestReport ? latestReport.improvementPlan.length : 0;
  const donePlanItems = latestReport
    ? latestReport.improvementPlan.filter((item) => completedPlanIds.includes(item.id)).length
    : 0;

  const trendData = [...completedSessions]
    .slice(0, 8)
    .reverse()
    .map((s, idx) => ({
      label: `#${idx + 1}`,
      score: s.report.overallScore,
      subtitle: s.config.role,
    }));

  const firstName = preferences.displayName.split(" ")[0] || "there";

  return (
    <div className="space-y-8">
      {/* Executive Welcome Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1221] shadow-sm">
        {!bannerFailed ? (
          <img
            src={BANNER_SRC}
            alt="Calm modern interview preparation workspace"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
          />
        ) : null}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0B1221] via-[#0B1221]/90 to-[#0B1221]/50"
          aria-hidden="true"
        />

        <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-11 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium tracking-wide text-indigo-300">
              Practice Smarter. Answer Better. Get Hired.
            </p>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-white leading-[1.18]">
              Welcome back, {firstName}. Ready for your next practice interview?
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              Target role: <span className="font-semibold text-white">{preferences.targetRole}</span>
              {" · "}
              {preferences.defaultExperienceLevel}
              {" · "}
              {preferences.defaultInterviewType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {activeSession ? (
              <button
                type="button"
                onClick={() => onNavigate("mock-interview")}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shadow-sm"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Resume Interview</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate("start-interview")}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shadow-sm"
              >
                <PlayCircle className="h-4 w-4" />
                <span>Start Mock Interview</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("answer-evaluator")}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-medium text-white border border-white/20 hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <span>Evaluate an Answer</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active Interview Resume Strip */}
      {activeSession && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white mt-0.5">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h2 className="font-display text-sm font-semibold text-slate-900 truncate">
                Interview in progress · {activeSession.config.role}
              </h2>
              <p className="text-xs text-slate-600 tabular-nums">
                Question {activeSession.currentMainNumber} of {activeSession.config.length}
                {" · "}
                {activeSession.config.interviewType}
                {" · "}
                {activeSession.transcript.length} response
                {activeSession.transcript.length === 1 ? "" : "s"} saved
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("mock-interview")}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Continue Session</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Completed Interviews</span>
            <CheckCircle2 className="h-4 w-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {totalCompleted}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {totalCompleted === 0 ? "No sessions finished yet" : "Saved in browser history"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Average Score</span>
            <TrendingUp className="h-4 w-4 text-indigo-500 shrink-0" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {averageScore !== null ? (
              <>
                {averageScore}
                <span className="text-base font-medium text-slate-400">/100</span>
              </>
            ) : (
              "—"
            )}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {averageScore !== null ? scoreLabelText(averageScore) : "Complete a session to track"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Best Session</span>
            <Trophy className="h-4 w-4 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {bestScore !== null ? (
              <>
                {bestScore}
                <span className="text-base font-medium text-slate-400">/100</span>
              </>
            ) : (
              "—"
            )}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {bestScore !== null ? "Personal high watermark" : "Target 80+ interview readiness"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Coaching Checks</span>
            <ClipboardCheck className="h-4 w-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {practiceChecks}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {evaluations.length} rubric · {starAnalyses.length} STAR
          </div>
        </div>
      </section>

      {/* Main Split: Trend Chart + Practice Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Score Progression
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Track overall interview readiness across your latest completed sessions.
              </p>
            </div>
            {totalCompleted > 0 && (
              <button
                type="button"
                onClick={() => onNavigate("performance-reports")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
              >
                View Reports
              </button>
            )}
          </div>

          <div className="pt-5">
            {trendData.length > 0 ? (
              <ScoreTrendChart data={trendData} />
            ) : (
              <div className="py-6">
                <EmptyState
                  compact
                  icon={BarChart3}
                  title="Your score trend will appear here"
                  description="Finish your first mock interview to unlock score tracking across technical knowledge, communication, structure, and examples."
                  actionLabel="Configure First Interview"
                  onAction={() => onNavigate("start-interview")}
                />
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Practice Studio
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Focused drills between full mock sessions.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => onNavigate("answer-evaluator")}
              className="group w-full px-5 py-4 flex items-start gap-3.5 text-left hover:bg-slate-50/90 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <ClipboardCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900">Answer Evaluator</div>
                <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                  Score any draft answer on a 5-part rubric with a stronger rewrite.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-colors shrink-0 mt-2" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("star-coach")}
              className="group w-full px-5 py-4 flex items-start gap-3.5 text-left hover:bg-slate-50/90 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Award className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900">STAR Answer Coach</div>
                <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                  Structure behavioral stories across Situation, Task, Action, and Result.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-colors shrink-0 mt-2" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("improvement-plan")}
              className="group w-full px-5 py-4 flex items-start gap-3.5 text-left hover:bg-slate-50/90 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Target className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900">Improvement Plan</div>
                <p className="mt-0.5 text-xs text-slate-500 leading-relaxed tabular-nums">
                  {totalPlanItems > 0
                    ? `${donePlanItems} of ${totalPlanItems} action items completed from your latest session.`
                    : "Turn performance gaps into prioritized weekly practice steps."}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-colors shrink-0 mt-2" />
            </button>
          </div>
        </section>
      </div>

      {/* Recent Interviews Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Interviews
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Open any completed session to review its performance report and takeaways.
            </p>
          </div>
          {completedSessions.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("interview-history")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
            >
              View All
            </button>
          )}
        </div>

        {completedSessions.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No completed interviews yet. Start a 5-question practice round to generate your first report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Role</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-6 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {completedSessions.slice(0, 5).map((session) => (
                  <tr
                    key={session.id}
                    onClick={() => onOpenReport(session.id)}
                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900">{session.config.role}</div>
                      <div className="text-xs text-slate-500">{session.report.readinessLevel}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {session.config.interviewType}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {session.config.experienceLevel}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(session.completedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td
                      className={`py-3.5 px-6 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${scoreTextColor(
                        session.report.overallScore
                      )}`}
                    >
                      {session.report.overallScore}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
