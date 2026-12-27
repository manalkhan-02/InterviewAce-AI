import {
  type AnswerEvaluationResult,
  type CoachingTone,
  type InterviewConfig,
  type InterviewTurn,
  type PerformanceReport,
  type QuestionStyle,
  type StarAnalysisResult,
  type TurnEvaluation,
} from "../types/interview";
import { createId } from "./storage";

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not connect to the InterviewAce server. Please check your connection and try again.");
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new Error("Received an unexpected response from the server. Please try again.");
  }

  if (!response.ok) {
    const errorMessage =
      typeof data.error === "string" && data.error.trim()
        ? data.error
        : "Something went wrong while processing your request. Please try again.";
    throw new Error(errorMessage);
  }

  return data as T;
}

export interface StartInterviewApiResult {
  role: string;
  experienceLevel: string;
  interviewType: string;
  length: 5 | 10;
  skills: string;
  greeting: string;
  firstQuestion: string;
  topicFocus: string;
  plannedTopics: string[];
  questionStyle: QuestionStyle;
}

export async function startInterviewApi(params: {
  role: string;
  customRole?: string;
  experienceLevel: string;
  interviewType: string;
  length: 5 | 10;
  skills: string;
  coachingTone: CoachingTone;
}): Promise<StartInterviewApiResult> {
  return postJson<StartInterviewApiResult>("/api/interview/start", params);
}

export interface RespondInterviewApiResult {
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

export async function respondInterviewApi(params: {
  role: string;
  experienceLevel: string;
  interviewType: string;
  skills: string;
  coachingTone: CoachingTone;
  totalMainQuestions: 5 | 10;
  mainQuestionNumber: number;
  isCurrentFollowUp: boolean;
  followUpsAskedForCurrent: number;
  currentQuestion: string;
  currentTopicFocus: string;
  answer: string;
  plannedTopics: string[];
  history: Array<{
    question: string;
    answer: string;
    isFollowUp: boolean;
    topicFocus: string;
  }>;
}): Promise<RespondInterviewApiResult> {
  return postJson<RespondInterviewApiResult>("/api/interview/respond", params);
}

export async function generateReportApi(params: {
  config: InterviewConfig;
  transcript: InterviewTurn[];
}): Promise<PerformanceReport> {
  const raw = await postJson<Omit<PerformanceReport, "improvementPlan"> & {
    improvementPlan: Array<Omit<PerformanceReport["improvementPlan"][number], "id">>;
  }>("/api/interview/report", {
    role: params.config.role,
    experienceLevel: params.config.experienceLevel,
    interviewType: params.config.interviewType,
    skills: params.config.skills,
    transcript: params.transcript,
  });

  return {
    ...raw,
    improvementPlan: (raw.improvementPlan || []).map((item, idx) => ({
      ...item,
      id: createId(`plan_${idx}`),
    })),
  };
}

export async function evaluateAnswerApi(params: {
  role: string;
  question: string;
  answer: string;
}): Promise<AnswerEvaluationResult> {
  const raw = await postJson<Omit<AnswerEvaluationResult, "id" | "createdAt" | "role" | "question" | "answer">>(
    "/api/evaluate",
    params
  );
  return {
    id: createId("eval"),
    createdAt: new Date().toISOString(),
    role: params.role,
    question: params.question,
    answer: params.answer,
    ...raw,
  };
}

export async function analyzeStarApi(params: {
  question: string;
  answer: string;
}): Promise<StarAnalysisResult> {
  const raw = await postJson<Omit<StarAnalysisResult, "id" | "createdAt" | "question" | "answer">>(
    "/api/star",
    params
  );
  return {
    id: createId("star"),
    createdAt: new Date().toISOString(),
    question: params.question,
    answer: params.answer,
    ...raw,
  };
}
