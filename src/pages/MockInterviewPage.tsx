import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  MessageSquare,
  Send,
} from "lucide-react";
import {
  AnalysisLoadingCard,
  EmptyState,
  NoticeBanner,
  ScoreRing,
} from "../components/FeedbackUI";
import { generateReportApi, respondInterviewApi } from "../lib/api";
import { createId } from "../lib/storage";
import {
  type ActiveInterviewSession,
  type CompletedInterviewSession,
  type InterviewTurn,
  type UserPreferences,
} from "../types/interview";

interface MockInterviewPageProps {
  session: ActiveInterviewSession | null;
  preferences: UserPreferences;
  onUpdateSession: (session: ActiveInterviewSession) => void;
  onDiscardSession: () => void;
  onExitToDashboard: () => void;
  onStartNew: () => void;
  onCompleteSession: (completed: CompletedInterviewSession) => void;
}

export function MockInterviewPage({
  session,
  preferences,
  onUpdateSession,
  onDiscardSession,
  onExitToDashboard,
  onStartNew,
  onCompleteSession,
}: MockInterviewPageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const pendingAdvance = session?.pendingAdvance ?? null;

  if (!session) {
    return (
      <div className="py-6">
        <EmptyState
          icon={MessageSquare}
          title="No active mock interview"
          description="Choose your target job role, experience level, and interview format to begin a live adaptive session with InterviewAce AI."
          actionLabel="Start New Interview"
          onAction={onStartNew}
        />
      </div>
    );
  }

  const totalQuestions = session.config.length;
  const mainCompletedCount = Math.min(
    totalQuestions,
    session.interviewComplete
      ? totalQuestions
      : pendingAdvance?.interviewComplete
      ? totalQuestions
      : Math.max(0, session.currentMainNumber - 1)
  );
  const progressPercent = Math.round((mainCompletedCount / totalQuestions) * 100);

  const handleSubmitAnswer = async () => {
    const answerText = session.currentDraft.trim();
    if (answerText.length < 3) {
      setError("Please type your answer before submitting (at least a short sentence).");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const response = await respondInterviewApi({
        role: session.config.role,
        experienceLevel: session.config.experienceLevel,
        interviewType: session.config.interviewType,
        skills: session.config.skills,
        coachingTone: preferences.coachingTone,
        totalMainQuestions: session.config.length,
        mainQuestionNumber: session.currentMainNumber,
        isCurrentFollowUp: session.isCurrentFollowUp,
        followUpsAskedForCurrent: session.followUpsAskedForCurrent,
        currentQuestion: session.currentQuestion,
        currentTopicFocus: session.currentTopicFocus,
        answer: answerText,
        plannedTopics: session.plannedTopics,
        history: session.transcript.map((t) => ({
          question: t.question,
          answer: t.answer,
          isFollowUp: t.isFollowUp,
          topicFocus: t.topicFocus,
        })),
      });

      const submittedTurn: InterviewTurn = {
        id: createId("turn"),
        questionNumber: session.currentMainNumber,
        isFollowUp: session.isCurrentFollowUp,
        topicFocus: session.currentTopicFocus,
        questionStyle: session.currentQuestionStyle,
        question: session.currentQuestion,
        answer: answerText,
        evaluation: response.evaluation,
        followUpReason: session.lastFollowUpReason || undefined,
        transitionNote: session.lastTransitionNote || undefined,
        submittedAt: new Date().toISOString(),
      };

      const nextTranscript = [...session.transcript, submittedTurn];

      if (response.interviewComplete) {
        onUpdateSession({
          ...session,
          transcript: nextTranscript,
          currentDraft: "",
          lastEvaluation: response.evaluation,
          lastTransitionNote: response.transitionNote,
          lastFollowUpReason: "",
          pendingAdvance: null,
          interviewComplete: true,
        });
      } else if (preferences.showInstantFeedback) {
        onUpdateSession({
          ...session,
          transcript: nextTranscript,
          currentDraft: "",
          lastEvaluation: response.evaluation,
          pendingAdvance: {
            evaluation: response.evaluation,
            shouldFollowUp: response.shouldFollowUp,
            followUpReason: response.followUpReason,
            interviewComplete: response.interviewComplete,
            transitionNote: response.transitionNote,
            nextQuestion: response.nextQuestion,
            nextTopicFocus: response.nextTopicFocus,
            nextQuestionStyle: response.nextQuestionStyle,
            nextMainQuestionNumber: response.nextMainQuestionNumber,
          },
        });
      } else {
        onUpdateSession({
          ...session,
          transcript: nextTranscript,
          currentMainNumber: response.nextMainQuestionNumber,
          isCurrentFollowUp: response.shouldFollowUp,
          followUpsAskedForCurrent: response.shouldFollowUp
            ? session.followUpsAskedForCurrent + 1
            : 0,
          currentTopicFocus: response.nextTopicFocus,
          currentQuestionStyle: response.nextQuestionStyle,
          currentQuestion: response.nextQuestion,
          currentDraft: "",
          lastTransitionNote: response.transitionNote,
          lastFollowUpReason: response.followUpReason,
          lastEvaluation: response.evaluation,
          pendingAdvance: null,
          interviewComplete: false,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to evaluate your answer right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceNext = () => {
    if (!pendingAdvance) return;
    onUpdateSession({
      ...session,
      currentMainNumber: pendingAdvance.nextMainQuestionNumber,
      isCurrentFollowUp: pendingAdvance.shouldFollowUp,
      followUpsAskedForCurrent: pendingAdvance.shouldFollowUp
        ? session.followUpsAskedForCurrent + 1
        : 0,
      currentTopicFocus: pendingAdvance.nextTopicFocus,
      currentQuestionStyle: pendingAdvance.nextQuestionStyle,
      currentQuestion: pendingAdvance.nextQuestion,
      currentDraft: "",
      lastTransitionNote: pendingAdvance.transitionNote,
      lastFollowUpReason: pendingAdvance.followUpReason,
      lastEvaluation: null,
      pendingAdvance: null,
      interviewComplete: false,
    });
    setError(null);
  };

  const handleFinishInterview = async () => {
    setError(null);
    setFinishing(true);
    try {
      const report = await generateReportApi({
        config: session.config,
        transcript: session.transcript,
      });

      const completed: CompletedInterviewSession = {
        id: session.id,
        completedAt: new Date().toISOString(),
        config: session.config,
        transcript: session.transcript,
        report,
      };
      onCompleteSession(completed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate your final report. Please try again."
      );
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Session Header & Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-xl font-bold text-slate-900">
              {session.config.role}
            </h1>
            <p className="text-xs text-slate-500">
              {session.config.interviewType}
              {" · "}
              {session.config.experienceLevel}
              {session.config.skills ? ` · Focus: ${session.config.skills}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExitModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit Interview</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-700 tabular-nums">
              {session.interviewComplete
                ? `All ${totalQuestions} main questions completed`
                : `Main Question ${session.currentMainNumber} of ${totalQuestions}${
                    session.isCurrentFollowUp ? " · Dynamic follow-up" : ""
                  }`}
            </span>
            <span className="font-mono font-semibold text-indigo-700 tabular-nums">
              {progressPercent}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {error && (
        <NoticeBanner variant="error" message={error} onDismiss={() => setError(null)} />
      )}

      {/* Main Dynamic Area */}
      {finishing ? (
        <AnalysisLoadingCard
          title="Compiling your performance report..."
          subtitle="Analyzing your complete transcript across all 5 scoring categories and building a personalized weekly improvement plan."
        />
      ) : session.interviewComplete ? (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Interview session complete
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                  {session.lastTransitionNote ||
                    "Great work finishing every question. Generate your full performance report and personalized improvement plan below."}
                </p>
                <p className="text-xs text-slate-500 tabular-nums pt-0.5">
                  {session.transcript.length} total Q&A turns recorded for {session.config.role}
                </p>
              </div>
            </div>

            {session.lastEvaluation ? (
              <ScoreRing score={session.lastEvaluation.score} max={10} size={86} label="Last turn" />
            ) : null}
          </div>

          {session.lastEvaluation && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">Final turn feedback: </span>
              {session.lastEvaluation.feedbackSummary}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={handleFinishInterview}
              disabled={finishing}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
            >
              <span>Finish Interview & View Report</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      ) : pendingAdvance ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-indigo-600">AI Interviewer Feedback</p>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {pendingAdvance.shouldFollowUp
                  ? "Follow-up question ready based on your answer"
                  : `Ready for Main Question ${pendingAdvance.nextMainQuestionNumber} of ${totalQuestions}`}
              </h2>
            </div>
            <ScoreRing score={pendingAdvance.evaluation.score} max={10} size={88} />
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {pendingAdvance.evaluation.feedbackSummary}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-emerald-800">What went well</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {pendingAdvance.evaluation.strength}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-amber-800">How to strengthen it</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {pendingAdvance.evaluation.improvementTip}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={handleAdvanceNext}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
            >
              <span>
                {pendingAdvance.shouldFollowUp ? "Answer Follow-Up Question" : "Next Question"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {session.transcript.length === 0 && session.greeting && (
            <p className="text-sm text-slate-600 pb-4 border-b border-slate-100 leading-relaxed">
              {session.greeting}
            </p>
          )}

          {session.lastTransitionNote && session.transcript.length > 0 && (
            <p className="text-sm text-slate-600 pb-4 border-b border-slate-100 leading-relaxed">
              {session.lastTransitionNote}
            </p>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-indigo-700">AI Interviewer</span>
              <span aria-hidden="true">·</span>
              <span>
                {session.isCurrentFollowUp
                  ? "Follow-Up Question"
                  : `Question ${session.currentMainNumber} of ${totalQuestions}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{session.currentTopicFocus}</span>
            </div>

            <h2 className="font-display text-xl sm:text-[23px] font-semibold text-slate-900 leading-snug">
              {session.currentQuestion}
            </h2>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="interview-answer"
              className="block text-xs font-semibold text-slate-700"
            >
              Your Answer
            </label>
            <textarea
              id="interview-answer"
              rows={7}
              value={session.currentDraft}
              onChange={(e) => {
                onUpdateSession({ ...session, currentDraft: e.target.value });
                if (error) setError(null);
              }}
              disabled={submitting}
              placeholder="Write your answer clearly as if speaking to an interviewer. Include practical examples or reasoning where relevant..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 transition-colors"
            />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Draft saves automatically in your browser</span>
              <span className="font-mono tabular-nums">
                {session.currentDraft.trim()
                  ? session.currentDraft.trim().split(/\s+/).length
                  : 0}{" "}
                words
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSubmitAnswer}
              disabled={submitting || !session.currentDraft.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Evaluating Answer...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit Answer</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Session Transcript */}
      {session.transcript.length > 0 && (
        <section className="space-y-3 pt-2">
          <h3 className="font-display text-sm font-semibold text-slate-700">
            Session Transcript ({session.transcript.length})
          </h3>
          <div className="space-y-3">
            {[...session.transcript].reverse().map((turn) => (
              <div
                key={turn.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.02)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {turn.isFollowUp
                      ? `Follow-up to Question ${turn.questionNumber}`
                      : `Main Question ${turn.questionNumber}`}
                    {" · "}
                    {turn.topicFocus}
                  </span>
                  <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                    {turn.evaluation.score}/10
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{turn.question}</p>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {turn.answer}
                </p>
                <div className="pt-2.5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                  <span className="font-semibold text-slate-700">Feedback: </span>
                  {turn.evaluation.feedbackSummary}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Exit Modal */}
      {exitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl">
            <h2 id="exit-dialog-title" className="font-display text-lg font-bold text-slate-900">
              Exit this mock interview?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Save your progress to resume right where you left off from the Dashboard, or discard this session to start fresh.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Keep Practicing
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitModalOpen(false);
                  onDiscardSession();
                }}
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 transition-colors"
              >
                Discard Session
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitModalOpen(false);
                  onExitToDashboard();
                }}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Save & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
