import { useState } from "react";
import { FileText, History, PlayCircle, Search, Trash2 } from "lucide-react";
import { scoreTextColor } from "../components/Charts";
import { EmptyState, NoticeBanner, PageHeader } from "../components/FeedbackUI";
import { INTERVIEW_TYPES, type CompletedInterviewSession } from "../types/interview";

interface InterviewHistoryPageProps {
  sessions: CompletedInterviewSession[];
  onOpenReport: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onStartNew: () => void;
}

export function InterviewHistoryPage({
  sessions,
  onOpenReport,
  onDeleteSession,
  onStartNew,
}: InterviewHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSessions = sessions.filter((s) => {
    const matchesType = typeFilter === "All" || s.config.interviewType === typeFilter;
    const matchesQuery =
      !normalizedQuery ||
      s.config.role.toLowerCase().includes(normalizedQuery) ||
      s.config.interviewType.toLowerCase().includes(normalizedQuery) ||
      s.config.experienceLevel.toLowerCase().includes(normalizedQuery) ||
      s.config.skills.toLowerCase().includes(normalizedQuery);
    return matchesType && matchesQuery;
  });

  if (sessions.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={History}
          title="No completed interviews yet"
          description="All finished mock interviews and their performance reports are saved locally in your browser so you can compare progress over time."
          actionLabel="Start First Interview"
          onAction={onStartNew}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interview History"
        description={`${sessions.length} completed session${
          sessions.length === 1 ? "" : "s"
        } saved locally in your browser.`}
        action={
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <PlayCircle className="h-4 w-4" />
            <span>New Interview</span>
          </button>
        }
      />

      {deletedNotice && (
        <NoticeBanner
          variant="info"
          message={deletedNotice}
          onDismiss={() => setDeletedNotice(null)}
        />
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by role, level, or skill..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          aria-label="Filter by interview type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="All">All Types</option>
          {INTERVIEW_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        {filteredSessions.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No sessions match your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3.5 px-6">Role & Readiness</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Level</th>
                  <th className="py-3.5 px-4 text-right">Turns</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{session.config.role}</div>
                      <div className="text-xs text-slate-500">
                        {session.report.readinessLevel}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      {session.config.interviewType}
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      {session.config.experienceLevel}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {session.transcript.length}
                    </td>
                    <td className="py-4 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(session.completedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td
                      className={`py-4 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${scoreTextColor(
                        session.report.overallScore
                      )}`}
                    >
                      {session.report.overallScore}/100
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      {confirmDeleteId === session.id ? (
                        <div className="inline-flex items-center gap-2.5 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSession(session.id);
                              setConfirmDeleteId(null);
                              setDeletedNotice(`Deleted the ${session.config.role} interview record.`);
                            }}
                            className="font-semibold text-rose-600 hover:text-rose-800"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-500 hover:text-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReport(session.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Report</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(session.id)}
                            aria-label={`Delete ${session.config.role} interview`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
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
