import { useState } from "react";
import { NAV_ITEMS, Sidebar, TopHeader } from "./components/Sidebar";
import {
  DEFAULT_PREFERENCES,
  addCompletedSession,
  addEvaluation,
  addStarAnalysis,
  clearAllInterviewData,
  deleteCompletedSession,
  deleteEvaluation,
  deleteStarAnalysis,
  loadActiveSession,
  loadCompletedPlanIds,
  loadCompletedSessions,
  loadEvaluations,
  loadPreferences,
  loadStarAnalyses,
  pruneCompletedPlanIds,
  saveActiveSession,
  savePreferences,
  toggleCompletedPlanId,
} from "./lib/storage";
import { AnswerEvaluatorPage } from "./pages/AnswerEvaluatorPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ImprovementPlanPage } from "./pages/ImprovementPlanPage";
import { InterviewHistoryPage } from "./pages/InterviewHistoryPage";
import { MockInterviewPage } from "./pages/MockInterviewPage";
import { PerformanceReportsPage } from "./pages/PerformanceReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StarCoachPage } from "./pages/StarCoachPage";
import { StartInterviewPage } from "./pages/StartInterviewPage";
import type {
  ActiveInterviewSession,
  AnswerEvaluationResult,
  CompletedInterviewSession,
  NavPageId,
  StarAnalysisResult,
  UserPreferences,
} from "./types/interview";

export default function App() {
  const [activePage, setActivePage] = useState<NavPageId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [activeSession, setActiveSession] = useState<ActiveInterviewSession | null>(() =>
    loadActiveSession()
  );
  const [completedSessions, setCompletedSessions] = useState<CompletedInterviewSession[]>(() =>
    loadCompletedSessions()
  );
  const [selectedReportId, setSelectedReportId] = useState<string | null>(() => {
    const initial = loadCompletedSessions();
    return initial[0]?.id ?? null;
  });
  const [evaluations, setEvaluations] = useState<AnswerEvaluationResult[]>(() =>
    loadEvaluations()
  );
  const [starAnalyses, setStarAnalyses] = useState<StarAnalysisResult[]>(() =>
    loadStarAnalyses()
  );
  const [completedPlanIds, setCompletedPlanIds] = useState<string[]>(() =>
    loadCompletedPlanIds()
  );

  const activeNavItem = NAV_ITEMS.find((item) => item.id === activePage);
  const activeNavTitle = activeNavItem?.label ?? "Dashboard";
  const activeNavGroup = activeNavItem?.group;

  const handleNavigate = (page: NavPageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSessionStarted = (session: ActiveInterviewSession) => {
    setActiveSession(session);
    saveActiveSession(session);
    handleNavigate("mock-interview");
  };

  const handleUpdateSession = (session: ActiveInterviewSession) => {
    setActiveSession(session);
    saveActiveSession(session);
  };

  const handleDiscardSession = () => {
    setActiveSession(null);
    saveActiveSession(null);
    handleNavigate("dashboard");
  };

  const handleCompleteSession = (completed: CompletedInterviewSession) => {
    const nextSessions = addCompletedSession(completed);
    setCompletedSessions(nextSessions);
    setSelectedReportId(completed.id);
    setActiveSession(null);
    saveActiveSession(null);
    handleNavigate("performance-reports");
  };

  const handleOpenReport = (sessionId: string) => {
    setSelectedReportId(sessionId);
    handleNavigate("performance-reports");
  };

  const handleDeleteSession = (sessionId: string) => {
    const target = completedSessions.find((s) => s.id === sessionId);
    if (target) {
      const removedIds = target.report.improvementPlan.map((item) => item.id);
      setCompletedPlanIds(pruneCompletedPlanIds(removedIds));
    }
    const next = deleteCompletedSession(sessionId);
    setCompletedSessions(next);
    if (selectedReportId === sessionId) {
      setSelectedReportId(next[0]?.id ?? null);
    }
  };

  const handleSaveEvaluation = (result: AnswerEvaluationResult) => {
    setEvaluations(addEvaluation(result));
  };

  const handleDeleteEvaluation = (id: string) => {
    setEvaluations(deleteEvaluation(id));
  };

  const handleSaveStarAnalysis = (result: StarAnalysisResult) => {
    setStarAnalyses(addStarAnalysis(result));
  };

  const handleDeleteStarAnalysis = (id: string) => {
    setStarAnalyses(deleteStarAnalysis(id));
  };

  const handleTogglePlanItem = (id: string) => {
    setCompletedPlanIds(toggleCompletedPlanId(id));
  };

  const handleSavePreferences = (nextPrefs: UserPreferences) => {
    setPreferences(nextPrefs);
    savePreferences(nextPrefs);
  };

  const handleClearAllData = () => {
    clearAllInterviewData();
    setPreferences(DEFAULT_PREFERENCES);
    setActiveSession(null);
    setCompletedSessions([]);
    setSelectedReportId(null);
    setEvaluations([]);
    setStarAnalyses([]);
    setCompletedPlanIds([]);
    handleNavigate("dashboard");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        preferences={preferences}
        hasActiveSession={Boolean(activeSession)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          pageTitle={activeNavTitle}
          pageGroup={activeNavGroup}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onStartNew={() => handleNavigate("start-interview")}
          showStartButton={activePage !== "start-interview" && activePage !== "mock-interview"}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 max-w-[1280px] w-full mx-auto">
          {activePage === "dashboard" && (
            <DashboardPage
              preferences={preferences}
              activeSession={activeSession}
              completedSessions={completedSessions}
              evaluations={evaluations}
              starAnalyses={starAnalyses}
              completedPlanIds={completedPlanIds}
              onNavigate={handleNavigate}
              onOpenReport={handleOpenReport}
            />
          )}

          {activePage === "start-interview" && (
            <StartInterviewPage
              preferences={preferences}
              hasActiveSession={Boolean(activeSession)}
              onSessionStarted={handleSessionStarted}
              onResumeActive={() => handleNavigate("mock-interview")}
            />
          )}

          {activePage === "mock-interview" && (
            <MockInterviewPage
              session={activeSession}
              preferences={preferences}
              onUpdateSession={handleUpdateSession}
              onDiscardSession={handleDiscardSession}
              onExitToDashboard={() => handleNavigate("dashboard")}
              onStartNew={() => handleNavigate("start-interview")}
              onCompleteSession={handleCompleteSession}
            />
          )}

          {activePage === "answer-evaluator" && (
            <AnswerEvaluatorPage
              preferences={preferences}
              evaluations={evaluations}
              onSaveEvaluation={handleSaveEvaluation}
              onDeleteEvaluation={handleDeleteEvaluation}
            />
          )}

          {activePage === "star-coach" && (
            <StarCoachPage
              analyses={starAnalyses}
              onSaveAnalysis={handleSaveStarAnalysis}
              onDeleteAnalysis={handleDeleteStarAnalysis}
            />
          )}

          {activePage === "performance-reports" && (
            <PerformanceReportsPage
              sessions={completedSessions}
              selectedSessionId={selectedReportId}
              onSelectSession={setSelectedReportId}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === "improvement-plan" && (
            <ImprovementPlanPage
              sessions={completedSessions}
              selectedSessionId={selectedReportId}
              onSelectSession={setSelectedReportId}
              completedPlanIds={completedPlanIds}
              onTogglePlanItem={handleTogglePlanItem}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === "interview-history" && (
            <InterviewHistoryPage
              sessions={completedSessions}
              onOpenReport={handleOpenReport}
              onDeleteSession={handleDeleteSession}
              onStartNew={() => handleNavigate("start-interview")}
            />
          )}

          {activePage === "settings" && (
            <SettingsPage
              preferences={preferences}
              totalSessions={completedSessions.length}
              totalEvaluations={evaluations.length}
              totalStarAnalyses={starAnalyses.length}
              onSavePreferences={handleSavePreferences}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
