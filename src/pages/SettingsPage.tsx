import { useState, type FormEvent } from "react";
import { Download, Trash2 } from "lucide-react";
import { NoticeBanner, PageHeader } from "../components/FeedbackUI";
import { exportAllDataAsJson } from "../lib/storage";
import {
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  JOB_ROLES,
  type CoachingTone,
  type InterviewLength,
  type UserPreferences,
} from "../types/interview";

interface SettingsPageProps {
  preferences: UserPreferences;
  totalSessions: number;
  totalEvaluations: number;
  totalStarAnalyses: number;
  onSavePreferences: (prefs: UserPreferences) => void;
  onClearAllData: () => void;
}

export function SettingsPage({
  preferences,
  totalSessions,
  totalEvaluations,
  totalStarAnalyses,
  onSavePreferences,
  onClearAllData,
}: SettingsPageProps) {
  const [form, setForm] = useState<UserPreferences>(preferences);
  const [notice, setNotice] = useState<{ variant: "success" | "info"; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = form.displayName.trim() || "Student";
    const trimmedRole = form.targetRole.trim() || "Software Developer";
    const nextPrefs = {
      ...form,
      displayName: trimmedName,
      targetRole: trimmedRole,
    };
    setForm(nextPrefs);
    onSavePreferences(nextPrefs);
    setNotice({ variant: "success", text: "Your preferences have been saved." });
  };

  const handleExport = () => {
    const json = exportAllDataAsJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interviewace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ variant: "info", text: "Backup JSON download started." });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Customize your default interview configuration, coaching tone, and locally stored history."
      />

      {notice && (
        <NoticeBanner
          variant={notice.variant}
          message={notice.text}
          onDismiss={() => setNotice(null)}
        />
      )}

      {/* Preferences Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <h2 className="font-display text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
          Profile & Interview Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="pref-name" className="block text-sm font-semibold text-slate-800">
              Display Name
            </label>
            <input
              id="pref-name"
              type="text"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              maxLength={60}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-role" className="block text-sm font-semibold text-slate-800">
              Target Job Role
            </label>
            <input
              id="pref-role"
              list="pref-role-list"
              type="text"
              value={form.targetRole}
              onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
              maxLength={80}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <datalist id="pref-role-list">
              {JOB_ROLES.filter((r) => r !== "Other / Custom Role").map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-level" className="block text-sm font-semibold text-slate-800">
              Default Experience Level
            </label>
            <select
              id="pref-level"
              value={form.defaultExperienceLevel}
              onChange={(e) => setForm({ ...form, defaultExperienceLevel: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-type" className="block text-sm font-semibold text-slate-800">
              Default Interview Type
            </label>
            <select
              id="pref-type"
              value={form.defaultInterviewType}
              onChange={(e) => setForm({ ...form, defaultInterviewType: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {INTERVIEW_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-800">
              Default Interview Length
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {([5, 10] as InterviewLength[]).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setForm({ ...form, defaultLength: len })}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    form.defaultLength === len
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {len} Questions
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-800">
              AI Coaching Tone
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(["Supportive", "Balanced", "Rigorous"] as CoachingTone[]).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setForm({ ...form, coachingTone: tone })}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    form.coachingTone === tone
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showInstantFeedback}
              onChange={(e) => setForm({ ...form, showInstantFeedback: e.target.checked })}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm">
              <span className="font-semibold text-slate-900 block">
                Show feedback between questions
              </span>
              <span className="text-xs text-slate-500 leading-relaxed">
                Pause after each submitted answer to review your score and coaching tip before continuing.
              </span>
            </span>
          </label>
        </div>

        <div className="flex items-center justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Local Data Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Local Storage Data
          </h2>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed tabular-nums">
            Your browser currently stores {totalSessions} completed interview
            {totalSessions === 1 ? "" : "s"}, {totalEvaluations} answer evaluation
            {totalEvaluations === 1 ? "" : "s"}, and {totalStarAnalyses} STAR{" "}
            {totalStarAnalyses === 1 ? "analysis" : "analyses"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export Backup (JSON)</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All Local Data</span>
            </button>
          ) : (
            <div className="inline-flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-700 font-semibold">
                Delete all saved history and preferences?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="font-semibold text-rose-700 hover:text-rose-900"
              >
                Yes, clear everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
