import { useState } from "react";
import { CheckCircle2, Circle, Target } from "lucide-react";
import { HorizontalScoreBar } from "../components/Charts";
import { EmptyState, PageHeader } from "../components/FeedbackUI";
import type { CompletedInterviewSession, NavPageId } from "../types/interview";

type PlanFilter = "all" | "high" | "remaining" | "completed";

interface ImprovementPlanPageProps {
  sessions: CompletedInterviewSession[];
  selectedSessionId: string | null;
  onSelectSession: (id: string) => void;
  completedPlanIds: string[];
  onTogglePlanItem: (id: string) => void;
  onNavigate: (page: NavPageId) => void;
}

export function ImprovementPlanPage({
  sessions,
  selectedSessionId,
  onSelectSession,
  completedPlanIds,
  onTogglePlanItem,
  onNavigate,
}: ImprovementPlanPageProps) {
  const [filter, setFilter] = useState<PlanFilter>("all");

  if (sessions.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={Target}
          title="Your personalized plan awaits"
          description="Finish a mock interview session and InterviewAce AI will turn your performance gaps into a prioritized weekly study and practice plan."
          actionLabel="Start Mock Interview"
          onAction={() => onNavigate("start-interview")}
        />
      </div>
    );
  }

  const session = sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];
  const items = session.report.improvementPlan;
  const completedCount = items.filter((item) => completedPlanIds.includes(item.id)).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filteredItems = items.filter((item) => {
    const isDone = completedPlanIds.includes(item.id);
    if (filter === "high") return item.priority === "High";
    if (filter === "completed") return isDone;
    if (filter === "remaining") return !isDone;
    return true;
  });

  const priorityColor = (priority: "High" | "Medium" | "Low") => {
    if (priority === "High") return "text-rose-700";
    if (priority === "Medium") return "text-amber-700";
    return "text-slate-600";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized Improvement Plan"
        description={`Actionable practice steps tailored to your answers in ${session.config.role} (${session.config.interviewType}).`}
        action={
          sessions.length > 1 ? (
            <select
              aria-label="Select session improvement plan"
              value={session.id}
              onChange={(e) => onSelectSession(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.config.role} ·{" "}
                  {new Date(s.completedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {/* Progress Strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Action Plan Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {completedCount} of {items.length} action items completed
              {progressPct === 100 ? " · All steps completed" : ""}
            </p>
          </div>
          <span
            className={`font-mono text-2xl font-bold tabular-nums ${
              progressPct === 100 ? "text-emerald-700" : "text-indigo-700"
            }`}
          >
            {progressPct}%
          </span>
        </div>
        <HorizontalScoreBar
          score={progressPct}
          max={100}
          tone={progressPct === 100 ? "emerald" : "indigo"}
        />
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: "all", label: "All Items" },
              { id: "high", label: "High Priority" },
              { id: "remaining", label: "Remaining" },
              { id: "completed", label: "Completed" },
            ] as Array<{ id: PlanFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate("star-coach")}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
        >
          Practice Behavioral Stories in STAR Coach
        </button>
      </div>

      {/* Checklist Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
          No action items match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const isDone = completedPlanIds.includes(item.id);
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 sm:p-6 transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.02)] ${
                  isDone ? "border-slate-200 bg-slate-50/75" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => onTogglePlanItem(item.id)}
                    aria-label={
                      isDone
                        ? `Mark "${item.title}" as incomplete`
                        : `Mark "${item.title}" as completed`
                    }
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3
                        className={`font-display text-base font-bold ${
                          isDone ? "line-through text-slate-500" : "text-slate-900"
                        }`}
                      >
                        {item.title}
                      </h3>
                      <div className="text-xs text-slate-500">
                        <span className={`font-semibold ${priorityColor(item.priority)}`}>
                          {item.priority} Priority
                        </span>
                        {" · "}
                        <span>{item.timeframe}</span>
                        {" · "}
                        <span>{item.focusArea}</span>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{item.action}</p>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-800">Practice exercise: </span>
                      {item.practiceExercise}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
