import {
  type ActiveInterviewSession,
  type AnswerEvaluationResult,
  type CompletedInterviewSession,
  type StarAnalysisResult,
  type UserPreferences,
} from "../types/interview";

const KEYS = {
  preferences: "interviewace_preferences_v1",
  activeSession: "interviewace_active_session_v1",
  sessions: "interviewace_completed_sessions_v1",
  evaluations: "interviewace_evaluations_v1",
  starAnalyses: "interviewace_star_analyses_v1",
  completedPlanIds: "interviewace_completed_plan_ids_v1",
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: "Alex Morgan",
  targetRole: "Frontend Developer",
  defaultExperienceLevel: "Fresh Graduate",
  defaultInterviewType: "Mixed Interview",
  defaultLength: 5,
  coachingTone: "Balanced",
  showInstantFeedback: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently in constrained browsers
  }
}

export function loadPreferences(): UserPreferences {
  const stored = safeRead<Partial<UserPreferences>>(KEYS.preferences, {});
  return { ...DEFAULT_PREFERENCES, ...stored };
}

export function savePreferences(prefs: UserPreferences): void {
  safeWrite(KEYS.preferences, prefs);
}

export function loadActiveSession(): ActiveInterviewSession | null {
  const session = safeRead<ActiveInterviewSession | null>(KEYS.activeSession, null);
  if (
    !session ||
    typeof session !== "object" ||
    !session.config ||
    typeof session.config.role !== "string" ||
    !Array.isArray(session.transcript) ||
    typeof session.currentQuestion !== "string"
  ) {
    return null;
  }
  return session;
}

export function saveActiveSession(session: ActiveInterviewSession | null): void {
  if (!session) {
    window.localStorage.removeItem(KEYS.activeSession);
    return;
  }
  safeWrite(KEYS.activeSession, session);
}

export function loadCompletedSessions(): CompletedInterviewSession[] {
  const list = safeRead<CompletedInterviewSession[]>(KEYS.sessions, []);
  return Array.isArray(list) ? list : [];
}

export function saveCompletedSessions(sessions: CompletedInterviewSession[]): void {
  safeWrite(KEYS.sessions, sessions);
}

export function addCompletedSession(session: CompletedInterviewSession): CompletedInterviewSession[] {
  const existing = loadCompletedSessions();
  const next = [session, ...existing.filter((item) => item.id !== session.id)].slice(0, 50);
  saveCompletedSessions(next);
  return next;
}

export function deleteCompletedSession(id: string): CompletedInterviewSession[] {
  const next = loadCompletedSessions().filter((item) => item.id !== id);
  saveCompletedSessions(next);
  return next;
}

export function loadEvaluations(): AnswerEvaluationResult[] {
  const list = safeRead<AnswerEvaluationResult[]>(KEYS.evaluations, []);
  return Array.isArray(list) ? list : [];
}

export function addEvaluation(result: AnswerEvaluationResult): AnswerEvaluationResult[] {
  const next = [result, ...loadEvaluations()].slice(0, 40);
  safeWrite(KEYS.evaluations, next);
  return next;
}

export function deleteEvaluation(id: string): AnswerEvaluationResult[] {
  const next = loadEvaluations().filter((item) => item.id !== id);
  safeWrite(KEYS.evaluations, next);
  return next;
}

export function loadStarAnalyses(): StarAnalysisResult[] {
  const list = safeRead<StarAnalysisResult[]>(KEYS.starAnalyses, []);
  return Array.isArray(list) ? list : [];
}

export function addStarAnalysis(result: StarAnalysisResult): StarAnalysisResult[] {
  const next = [result, ...loadStarAnalyses()].slice(0, 40);
  safeWrite(KEYS.starAnalyses, next);
  return next;
}

export function deleteStarAnalysis(id: string): StarAnalysisResult[] {
  const next = loadStarAnalyses().filter((item) => item.id !== id);
  safeWrite(KEYS.starAnalyses, next);
  return next;
}

export function loadCompletedPlanIds(): string[] {
  const list = safeRead<string[]>(KEYS.completedPlanIds, []);
  return Array.isArray(list) ? list : [];
}

export function toggleCompletedPlanId(id: string): string[] {
  const current = new Set(loadCompletedPlanIds());
  if (current.has(id)) {
    current.delete(id);
  } else {
    current.add(id);
  }
  const next = Array.from(current);
  safeWrite(KEYS.completedPlanIds, next);
  return next;
}

export function pruneCompletedPlanIds(removedIds: string[]): string[] {
  if (removedIds.length === 0) return loadCompletedPlanIds();
  const removeSet = new Set(removedIds);
  const next = loadCompletedPlanIds().filter((id) => !removeSet.has(id));
  safeWrite(KEYS.completedPlanIds, next);
  return next;
}

export function exportAllDataAsJson(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    preferences: loadPreferences(),
    completedSessions: loadCompletedSessions(),
    evaluations: loadEvaluations(),
    starAnalyses: loadStarAnalyses(),
    completedPlanIds: loadCompletedPlanIds(),
  };
  return JSON.stringify(payload, null, 2);
}

export function clearAllInterviewData(): void {
  Object.values(KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
