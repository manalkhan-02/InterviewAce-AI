import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Loader2, PlayCircle } from "lucide-react";
import { AnalysisLoadingCard, NoticeBanner, PageHeader } from "../components/FeedbackUI";
import { startInterviewApi } from "../lib/api";
import { createId } from "../lib/storage";
import {
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  JOB_ROLES,
  type ActiveInterviewSession,
  type InterviewLength,
  type UserPreferences,
} from "../types/interview";

const SUGGESTED_TOPICS = [
  "HTML, CSS, JavaScript",
  "React & TypeScript",
  "Python",
  "SQL & Database fundamentals",
  "Communication skills",
  "Problem-solving",
  "Teamwork & conflict resolution",
  "REST APIs",
];

interface StartInterviewPageProps {
  preferences: UserPreferences;
  hasActiveSession: boolean;
  onSessionStarted: (session: ActiveInterviewSession) => void;
  onResumeActive: () => void;
}

export function StartInterviewPage({
  preferences,
  hasActiveSession,
  onSessionStarted,
  onResumeActive,
}: StartInterviewPageProps) {
  const defaultRoleInList = JOB_ROLES.includes(
    preferences.targetRole as (typeof JOB_ROLES)[number]
  )
    ? preferences.targetRole
    : "Software Developer";

  const [role, setRole] = useState<string>(defaultRoleInList);
  const [customRole, setCustomRole] = useState<string>("");
  const [experienceLevel, setExperienceLevel] = useState<string>(
    preferences.defaultExperienceLevel || EXPERIENCE_LEVELS[1]
  );
  const [interviewType, setInterviewType] = useState<string>(
    preferences.defaultInterviewType || INTERVIEW_TYPES[3]
  );
  const [length, setLength] = useState<InterviewLength>(preferences.defaultLength || 5);
  const [skills, setSkills] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveRole = role === "Other / Custom Role" ? customRole.trim() : role;

  const appendSuggestedTopic = (topic: string) => {
    const existing = skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (existing.some((item) => item.toLowerCase() === topic.toLowerCase())) {
      return;
    }
    setSkills(existing.length ? `${existing.join(", ")}, ${topic}` : topic);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (role === "Other / Custom Role" && !customRole.trim()) {
      setError("Please enter your custom job title to continue.");
      return;
    }

    setLoading(true);
    try {
      const result = await startInterviewApi({
        role,
        customRole: role === "Other / Custom Role" ? customRole.trim() : undefined,
        experienceLevel,
        interviewType,
        length,
        skills: skills.trim(),
        coachingTone: preferences.coachingTone,
      });

      const session: ActiveInterviewSession = {
        id: createId("session"),
        config: {
          role: result.role,
          experienceLevel: result.experienceLevel,
          interviewType: result.interviewType,
          length: result.length,
          skills: result.skills,
        },
        greeting: result.greeting,
        plannedTopics: result.plannedTopics,
        startedAt: new Date().toISOString(),
        currentMainNumber: 1,
        isCurrentFollowUp: false,
        followUpsAskedForCurrent: 0,
        currentTopicFocus: result.topicFocus,
        currentQuestionStyle: result.questionStyle,
        currentQuestion: result.firstQuestion,
        currentDraft: "",
        lastTransitionNote: "",
        lastFollowUpReason: "",
        lastEvaluation: null,
        pendingAdvance: null,
        interviewComplete: false,
        transcript: [],
      };

      onSessionStarted(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start your interview. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Interview Setup"
        description="Configure your role, experience level, and focus topics. Every session dynamically generates tailored questions and adaptive follow-ups based on your answers."
        action={
          hasActiveSession ? (
            <button
              type="button"
              onClick={onResumeActive}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <span>Resume Current Session</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : undefined
        }
      />

      {hasActiveSession && (
        <NoticeBanner
          variant="info"
          message="You have an interview session currently in progress. Starting a new interview will replace it unless you resume it first."
        />
      )}

      {loading ? (
        <AnalysisLoadingCard
          title="Preparing your tailored mock interview..."
          subtitle={`Building a ${length}-question ${interviewType.toLowerCase()} plan for ${effectiveRole || "your target role"} (${experienceLevel}).`}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            {error && (
              <NoticeBanner
                variant="error"
                message={error}
                onDismiss={() => setError(null)}
              />
            )}

            {/* 01. Job Role */}
            <div className="space-y-2.5">
              <label
                htmlFor="job-role-select"
                className="block font-display text-sm font-semibold text-slate-900"
              >
                01. Job Role
              </label>
              <select
                id="job-role-select"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {JOB_ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              {role === "Other / Custom Role" && (
                <div className="pt-2">
                  <label
                    htmlFor="custom-role-input"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Enter Custom Job Title
                  </label>
                  <input
                    id="custom-role-input"
                    type="text"
                    value={customRole}
                    onChange={(e) => {
                      setCustomRole(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g., Junior QA Engineer, Marketing Coordinator"
                    maxLength={100}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}
            </div>

            {/* 02. Experience Level */}
            <div className="space-y-2.5">
              <span className="block font-display text-sm font-semibold text-slate-900">
                02. Experience Level
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EXPERIENCE_LEVELS.map((level) => {
                  const selected = experienceLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setExperienceLevel(level)}
                      className={`rounded-xl border px-4 py-3 flex items-center justify-between text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        selected
                          ? "border-indigo-600 bg-indigo-50/80 text-indigo-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span>{level}</span>
                      {selected ? <Check className="h-4 w-4 text-indigo-600 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 03. Interview Type */}
            <div className="space-y-2.5">
              <span className="block font-display text-sm font-semibold text-slate-900">
                03. Interview Type
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {INTERVIEW_TYPES.map((type) => {
                  const selected = interviewType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setInterviewType(type)}
                      className={`rounded-xl border px-4 py-3 flex items-center justify-between text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        selected
                          ? "border-indigo-600 bg-indigo-50/80 text-indigo-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span>{type}</span>
                      {selected ? <Check className="h-4 w-4 text-indigo-600 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 04. Interview Length */}
            <div className="space-y-2.5">
              <span className="block font-display text-sm font-semibold text-slate-900">
                04. Interview Length
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                {([5, 10] as InterviewLength[]).map((option) => {
                  const selected = length === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLength(option)}
                      className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {option} Questions
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 05. Optional Skills or Topics */}
            <div className="space-y-2.5">
              <label
                htmlFor="skills-input"
                className="block font-display text-sm font-semibold text-slate-900"
              >
                05. Optional Skills or Topics
              </label>
              <input
                id="skills-input"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g., HTML, CSS, JavaScript, Database fundamentals, Teamwork"
                maxLength={350}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                <span>Quick add:</span>
                {SUGGESTED_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => appendSuggestedTopic(topic)}
                    className="text-indigo-600 hover:text-indigo-800 hover:underline font-medium"
                  >
                    + {topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                Estimated duration:{" "}
                <span className="font-semibold text-slate-700 tabular-nums">
                  {length === 5 ? "8–12 minutes" : "18–25 minutes"}
                </span>
              </span>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Preparing Questions...</span>
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    <span>Start Interview</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Sticky Summary Sidebar */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-24">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Session Summary
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Questions are dynamically tailored to these selections.
              </p>
            </div>

            <dl className="space-y-3 text-sm border-t border-slate-100 pt-4">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {effectiveRole || "Not specified yet"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Level</dt>
                <dd className="font-medium text-slate-900 text-right">{experienceLevel}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Format</dt>
                <dd className="font-medium text-slate-900 text-right">{interviewType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Main Questions</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">{length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Coaching Tone</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {preferences.coachingTone}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <h3 className="font-semibold text-slate-900 text-sm">What to expect</h3>
              <p>
                <span className="font-mono text-indigo-700 font-semibold mr-1.5">01</span>
                One focused question appears at a time — no rigid static script.
              </p>
              <p>
                <span className="font-mono text-indigo-700 font-semibold mr-1.5">02</span>
                Dynamic follow-ups probe vague points or ask for practical examples.
              </p>
              <p>
                <span className="font-mono text-indigo-700 font-semibold mr-1.5">03</span>
                Finishing unlocks a full score report and personalized action plan.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
