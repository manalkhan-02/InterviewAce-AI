export type NavPageId =
  | "dashboard"
  | "start-interview"
  | "mock-interview"
  | "answer-evaluator"
  | "star-coach"
  | "performance-reports"
  | "improvement-plan"
  | "interview-history"
  | "settings";

export const JOB_ROLES = [
  "Software Developer",
  "Web Developer",
  "Frontend Developer",
  "Backend Developer",
  "Data Analyst",
  "UI/UX Designer",
  "Digital Marketing Specialist",
  "Business Analyst",
  "HR Assistant",
  "Customer Support Representative",
  "General Entry-Level Position",
  "Other / Custom Role",
] as const;

export const EXPERIENCE_LEVELS = [
  "Beginner / Student",
  "Fresh Graduate",
  "Entry-Level",
  "Intermediate",
] as const;

export const INTERVIEW_TYPES = [
  "Technical Interview",
  "HR Interview",
  "Behavioral Interview",
  "Mixed Interview",
] as const;

export type InterviewLength = 5 | 10;

export type QuestionStyle = "technical" | "behavioral" | "hr" | "situational";

export type CoachingTone = "Supportive" | "Balanced" | "Rigorous";

export interface UserPreferences {
  displayName: string;
  targetRole: string;
  defaultExperienceLevel: string;
  defaultInterviewType: string;
  defaultLength: InterviewLength;
  coachingTone: CoachingTone;
  showInstantFeedback: boolean;
}

export interface InterviewConfig {
  role: string;
  experienceLevel: string;
  interviewType: string;
  length: InterviewLength;
  skills: string;
}

export interface TurnEvaluation {
  score: number;
  feedbackSummary: string;
  strength: string;
  improvementTip: string;
}

export interface InterviewTurn {
  id: string;
  questionNumber: number; // Main question number (1..length)
  isFollowUp: boolean;
  topicFocus: string;
  questionStyle: QuestionStyle;
  question: string;
  answer: string;
  evaluation: TurnEvaluation;
  followUpReason?: string;
  transitionNote?: string;
  submittedAt: string;
}

export interface PendingAdvance {
  evaluation: TurnEvaluation;
  shouldFollowUp: boolean;
  followUpReason: string;
  interviewComplete: boolean;
  transitionNote: string;
  nextQuestion: string;
  nextTopicFocus: string;
  nextQuestionStyle: QuestionStyle;
  nextMainQuestionNumber: number;
}

export interface ActiveInterviewSession {
  id: string;
  config: InterviewConfig;
  greeting: string;
  plannedTopics: string[];
  startedAt: string;
  currentMainNumber: number;
  isCurrentFollowUp: boolean;
  followUpsAskedForCurrent: number;
  currentTopicFocus: string;
  currentQuestionStyle: QuestionStyle;
  currentQuestion: string;
  currentDraft: string;
  lastTransitionNote: string;
  lastFollowUpReason: string;
  lastEvaluation: TurnEvaluation | null;
  pendingAdvance?: PendingAdvance | null;
  interviewComplete: boolean;
  transcript: InterviewTurn[];
}

export interface ReportCategory {
  name: string;
  score: number;
  summary: string;
}

export interface QuestionReview {
  questionNumber: number;
  question: string;
  answerSummary: string;
  score: number;
  keyTakeaway: string;
  idealApproach: string;
}

export interface ImprovementPlanItem {
  id: string;
  title: string;
  focusArea: string;
  priority: "High" | "Medium" | "Low";
  timeframe: string;
  action: string;
  practiceExercise: string;
  completed?: boolean;
}

export interface PerformanceReport {
  overallScore: number;
  readinessLevel: string;
  executiveSummary: string;
  categories: ReportCategory[];
  strengths: string[];
  weaknesses: string[];
  questionReviews: QuestionReview[];
  improvementPlan: ImprovementPlanItem[];
}

export interface CompletedInterviewSession {
  id: string;
  completedAt: string;
  config: InterviewConfig;
  transcript: InterviewTurn[];
  report: PerformanceReport;
}

export interface RubricCategory {
  score: number;
  feedback: string;
}

export interface AnswerEvaluationResult {
  id: string;
  createdAt: string;
  role: string;
  question: string;
  answer: string;
  overallScore: number;
  categories: {
    relevance: RubricCategory;
    clarity: RubricCategory;
    structure: RubricCategory;
    technicalAccuracy: RubricCategory;
    completeness: RubricCategory;
  };
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  improvedAnswer: string;
  whyBetter: string;
}

export interface StarComponentAnalysis {
  status: "Strong" | "Partial" | "Missing";
  extractedText: string;
  feedback: string;
  guidance: string;
}

export interface StarAnalysisResult {
  id: string;
  createdAt: string;
  question: string;
  answer: string;
  overallReadiness: number;
  situation: StarComponentAnalysis;
  task: StarComponentAnalysis;
  action: StarComponentAnalysis;
  result: StarComponentAnalysis;
  missingOrWeakSummary: string;
  improvedSample: string;
  convincingTips: string[];
  measurableResultIdeas: string[];
}
