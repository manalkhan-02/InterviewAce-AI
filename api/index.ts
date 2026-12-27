import "dotenv/config";
import express, { type Request, type Response } from "express";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

const app = express();
app.use(express.json({ limit: "2mb" }));

// Handle malformed JSON request bodies with a structured 400 response
app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && (err as { status?: number }).status === 400 && "body" in (err as object)) {
    res.status(400).json({ error: "Invalid JSON request body." });
    return;
  }
  next(err);
});

// Shared Gemini client factory (server-side only)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Please add it to your server environment variables (Vercel Project Settings > Environment Variables, or AI Studio Settings > Secrets) and try again."
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function parseJsonOutput<T>(raw: string | undefined, fallbackLabel: string): T {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    throw new Error(`The AI returned an empty response while generating ${fallbackLabel}. Please try again.`);
  }
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`The AI returned malformed JSON for ${fallbackLabel}. Please try again.`);
  }
}

async function callGeminiJson<T>(options: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel?: "minimal" | "low" | "medium" | "high";
  label: string;
}): Promise<T> {
  const ai = getGeminiClient();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: options.systemInstruction,
        input: options.input,
        store: false,
        generation_config: options.thinkingLevel
          ? { thinking_level: options.thinkingLevel }
          : undefined,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: options.schema,
        },
      });
      return parseJsonOutput<T>(interaction.output_text, options.label);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number } | null)?.status;
      // Do not retry auth, invalid-request, model-not-found, or quota errors
      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 404 ||
        status === 429 ||
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("INVALID_ARGUMENT") ||
        msg.includes("NOT_FOUND")
      ) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }
  throw lastError;
}

function sendApiError(res: Response, err: unknown, fallbackMessage: string): void {
  const message = err instanceof Error ? err.message : String(err);
  const statusHint = (err as { status?: number } | null)?.status;

  if (
    message.includes("API_KEY_INVALID") ||
    message.includes("PERMISSION_DENIED") ||
    statusHint === 403 ||
    statusHint === 401
  ) {
    res.status(403).json({
      error: "The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in your server environment variables.",
    });
    return;
  }
  if (message.includes("RESOURCE_EXHAUSTED") || statusHint === 429) {
    const isDailyLimit = /per day|daily/i.test(message);
    res.status(429).json({
      error: isDailyLimit
        ? `The daily free-tier request limit for "${GEMINI_MODEL}" has been reached. Try again after the quota resets, switch GEMINI_MODEL, or use a billing-enabled API key.`
        : "AI request limit reached right now. Please wait a moment and try again.",
    });
    return;
  }
  if (message.includes("NOT_FOUND") || statusHint === 404) {
    res.status(404).json({
      error: `The configured Gemini model ("${GEMINI_MODEL}") was not found. Please check GEMINI_MODEL in your environment configuration.`,
    });
    return;
  }
  if (message.includes("GEMINI_API_KEY is not configured")) {
    res.status(500).json({ error: message });
    return;
  }
  if (statusHint === 400) {
    res.status(400).json({ error: message });
    return;
  }
  console.error("[InterviewAce API Error]:", message);
  res.status(500).json({ error: fallbackMessage });
}

function clampNumber(value: unknown, min: number, max: number, fallback = min): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

// Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, model: GEMINI_MODEL });
});

// ---------------------------------------------------------------------------
// 1. POST /api/interview/start
// Generates the interview opening, topic plan, and first tailored question
// ---------------------------------------------------------------------------
interface StartInterviewResponse {
  greeting: string;
  firstQuestion: string;
  topicFocus: string;
  plannedTopics: string[];
  questionStyle: "technical" | "behavioral" | "hr" | "situational";
}

app.post("/api/interview/start", async (req: Request, res: Response) => {
  try {
    const rawRole = cleanText(req.body?.role, 120);
    const customRole = cleanText(req.body?.customRole, 120);
    const experienceLevel = cleanText(req.body?.experienceLevel, 60);
    const interviewType = cleanText(req.body?.interviewType, 60);
    const skills = cleanText(req.body?.skills, 400);
    const length = Number(req.body?.length);
    const coachingTone = cleanText(req.body?.coachingTone, 40) || "Balanced";

    const effectiveRole = rawRole === "Other / Custom Role" ? customRole : rawRole;
    if (!effectiveRole) {
      res.status(400).json({ error: "Please select or enter a valid job role." });
      return;
    }
    if (!experienceLevel || !interviewType) {
      res.status(400).json({ error: "Please select an experience level and interview type." });
      return;
    }
    const validLength = length === 10 ? 10 : 5;

    const systemInstruction = [
      "You are InterviewAce AI, a realistic, encouraging, and professional job interviewer.",
      "Your task is to begin a structured mock interview tailored specifically to the candidate's job role, experience level, interview type, and optional topics.",
      `Coaching tone: ${coachingTone}.`,
      "Always ask one clear, realistic opening question appropriate for the candidate's experience level.",
      "For Beginner / Student and Fresh Graduate levels, focus on fundamentals, coursework, projects, and potential rather than senior system architecture.",
      "Create a diverse list of planned topics matching the exact requested question count so future questions cover varied skills without repetition.",
      "Do not include markdown formatting or numbering inside the question string.",
    ].join(" ");

    const input = [
      `Job Role: ${effectiveRole}`,
      `Experience Level: ${experienceLevel}`,
      `Interview Type: ${interviewType}`,
      `Total Main Questions: ${validLength}`,
      skills ? `Optional Skills / Topics to Prioritize: ${skills}` : "Optional Skills / Topics: None specified (cover core fundamentals for this role).",
      "Generate a concise welcoming greeting (1-2 sentences), a list of plannedTopics (exactly " + validLength + " distinct topic strings), and the first main interview question matching plannedTopics[0].",
    ].join("\n");

    const schema = {
      type: "object",
      properties: {
        greeting: {
          type: "string",
          description: "Brief warm interviewer greeting introducing the session (1-2 sentences).",
        },
        plannedTopics: {
          type: "array",
          items: { type: "string" },
          description: "Distinct topic focus areas for each main question in the session.",
        },
        topicFocus: {
          type: "string",
          description: "Short topic label for the first question.",
        },
        firstQuestion: {
          type: "string",
          description: "The first realistic, role-appropriate interview question.",
        },
        questionStyle: {
          type: "string",
          enum: ["technical", "behavioral", "hr", "situational"],
        },
      },
      required: ["greeting", "plannedTopics", "topicFocus", "firstQuestion", "questionStyle"],
    };

    const data = await callGeminiJson<StartInterviewResponse>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: "low",
      label: "the opening interview question",
    });

    const firstQuestion = cleanText(data.firstQuestion, 800);
    if (!firstQuestion) {
      throw new Error("The AI did not generate an opening question. Please try again.");
    }
    const allowedStyles = new Set(["technical", "behavioral", "hr", "situational"]);
    const questionStyle = allowedStyles.has(data.questionStyle) ? data.questionStyle : "technical";

    res.json({
      role: effectiveRole,
      experienceLevel,
      interviewType,
      length: validLength,
      skills,
      greeting: cleanText(data.greeting, 400),
      firstQuestion,
      topicFocus: cleanText(data.topicFocus, 100) || "Core Fundamentals",
      plannedTopics: Array.isArray(data.plannedTopics)
        ? data.plannedTopics.slice(0, validLength).map((t) => cleanText(t, 120)).filter(Boolean)
        : [],
      questionStyle,
    });
  } catch (err) {
    sendApiError(res, err, "Unable to start the interview right now. Please try again.");
  }
});

// ---------------------------------------------------------------------------
// 2. POST /api/interview/respond
// Evaluates the candidate's answer and adaptively generates either a dynamic
// follow-up question or the next main question (or signals session completion)
// ---------------------------------------------------------------------------
interface TranscriptEntryInput {
  question: string;
  answer: string;
  isFollowUp: boolean;
  topicFocus: string;
  score?: number;
}

interface RespondApiOutput {
  score: number;
  feedbackSummary: string;
  strength: string;
  improvementTip: string;
  shouldFollowUp: boolean;
  followUpReason: string;
  nextQuestion: string;
  nextTopicFocus: string;
  nextQuestionStyle: "technical" | "behavioral" | "hr" | "situational";
  transitionNote: string;
}

app.post("/api/interview/respond", async (req: Request, res: Response) => {
  try {
    const role = cleanText(req.body?.role, 120);
    const experienceLevel = cleanText(req.body?.experienceLevel, 60);
    const interviewType = cleanText(req.body?.interviewType, 60);
    const skills = cleanText(req.body?.skills, 400);
    const coachingTone = cleanText(req.body?.coachingTone, 40) || "Balanced";
    const totalMainQuestions = Number(req.body?.totalMainQuestions) === 10 ? 10 : 5;
    const mainQuestionNumber = clampNumber(req.body?.mainQuestionNumber, 1, totalMainQuestions, 1);
    const isCurrentFollowUp = Boolean(req.body?.isCurrentFollowUp);
    const followUpsAskedForCurrent = clampNumber(req.body?.followUpsAskedForCurrent, 0, 2, 0);
    const currentQuestion = cleanText(req.body?.currentQuestion, 1000);
    const currentTopicFocus = cleanText(req.body?.currentTopicFocus, 120);
    const userAnswer = cleanText(req.body?.answer, 4000);

    const plannedTopics: string[] = Array.isArray(req.body?.plannedTopics)
      ? req.body.plannedTopics.slice(0, 12).map((t: unknown) => cleanText(t, 120)).filter(Boolean)
      : [];

    const rawHistory: unknown[] = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: TranscriptEntryInput[] = rawHistory
      .slice(-12)
      .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item: Record<string, unknown>) => ({
        question: cleanText(item.question, 500),
        answer: cleanText(item.answer, 800),
        isFollowUp: Boolean(item.isFollowUp),
        topicFocus: cleanText(item.topicFocus, 100),
      }));

    if (!role || !currentQuestion) {
      res.status(400).json({ error: "Missing interview context for this response." });
      return;
    }
    if (userAnswer.length < 2) {
      res.status(400).json({ error: "Please write an answer before submitting." });
      return;
    }

    const canAskFollowUp = !isCurrentFollowUp && followUpsAskedForCurrent < 1;
    const isFinalMainQuestion = mainQuestionNumber >= totalMainQuestions;
    const nextMainIndex = mainQuestionNumber; // 0-based index for next main question
    const suggestedNextTopic = plannedTopics[nextMainIndex] || "";

    const historySummary = history.length
      ? history
          .map(
            (entry, i) =>
              `${i + 1}. [${entry.isFollowUp ? "Follow-up" : "Main"} - ${entry.topicFocus}] Q: ${entry.question}\n   A: ${entry.answer}`
          )
          .join("\n")
      : "No earlier turns yet.";

    const systemInstruction = [
      "You are InterviewAce AI, an adaptive, encouraging, and fair job interviewer.",
      `Coaching tone: ${coachingTone}.`,
      "Evaluate the candidate's latest answer honestly from 1 to 10 (never give a high score simply for length; reward accuracy, relevance, clarity, and concrete examples).",
      "Be supportive and constructive — never insult or discourage the candidate.",
      canAskFollowUp
        ? "You MAY set shouldFollowUp to true ONLY if a brief, highly relevant follow-up directly based on the candidate's answer would clarify a vague point, deepen a good answer with a practical example, or gently probe a missing core detail. Keep it natural and conversational."
        : "You MUST set shouldFollowUp to false because a follow-up has already been asked for this main question.",
      isFinalMainQuestion
        ? "If shouldFollowUp is false, the interview is complete! Set nextQuestion to an empty string and provide a warm closing transitionNote."
        : "If shouldFollowUp is false, ask the next distinct main question (do NOT repeat earlier questions or topics). Match the experience level and interview type.",
      "No markdown fences, no numbering prefixes in nextQuestion.",
    ].join(" ");

    const input = [
      `Job Role: ${role}`,
      `Experience Level: ${experienceLevel}`,
      `Interview Type: ${interviewType}`,
      skills ? `Focus Skills: ${skills}` : "",
      `Progress: Main question ${mainQuestionNumber} of ${totalMainQuestions} (${isCurrentFollowUp ? "currently answering a follow-up" : "answering main question"})`,
      `Can ask follow-up now: ${canAskFollowUp ? "YES" : "NO"}`,
      `Next main question planned topic: ${isFinalMainQuestion ? "NONE (Session ending)" : suggestedNextTopic || "Choose a new relevant topic not yet asked"}`,
      "",
      "Earlier interview context:",
      historySummary,
      "",
      `Current Question (${currentTopicFocus}): ${currentQuestion}`,
      `Candidate Answer: ${userAnswer}`,
      "",
      "Respond with a fair score (1-10), brief constructive feedbackSummary, one specific strength, one actionable improvementTip, whether to ask a follow-up (shouldFollowUp), a short transitionNote, and the nextQuestion (empty string only when session is complete).",
    ]
      .filter(Boolean)
      .join("\n");

    const schema = {
      type: "object",
      properties: {
        score: { type: "integer", description: "Realistic score from 1 to 10." },
        feedbackSummary: { type: "string", description: "Concise 1-2 sentence assessment of the answer." },
        strength: { type: "string", description: "One concrete thing done well." },
        improvementTip: { type: "string", description: "One specific way to make the answer stronger." },
        shouldFollowUp: { type: "boolean" },
        followUpReason: { type: "string", description: "Brief note explaining why a follow-up is or is not asked." },
        transitionNote: { type: "string", description: "Brief natural interviewer transition before the next question or closing remark." },
        nextQuestion: { type: "string", description: "Dynamic follow-up question or next main question. Empty string if interview is finished." },
        nextTopicFocus: { type: "string", description: "Short topic label for nextQuestion." },
        nextQuestionStyle: {
          type: "string",
          enum: ["technical", "behavioral", "hr", "situational"],
        },
      },
      required: [
        "score",
        "feedbackSummary",
        "strength",
        "improvementTip",
        "shouldFollowUp",
        "followUpReason",
        "transitionNote",
        "nextQuestion",
        "nextTopicFocus",
        "nextQuestionStyle",
      ],
    };

    const data = await callGeminiJson<RespondApiOutput>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: "low",
      label: "adaptive interview feedback",
    });

    const candidateNextQuestion = cleanText(data.nextQuestion, 800);
    const resolvedShouldFollowUp = canAskFollowUp && Boolean(data.shouldFollowUp) && Boolean(candidateNextQuestion);
    const interviewComplete = !resolvedShouldFollowUp && isFinalMainQuestion;
    if (!interviewComplete && !candidateNextQuestion) {
      throw new Error("The AI did not return the next interview question. Please try submitting again.");
    }
    const allowedStyles = new Set(["technical", "behavioral", "hr", "situational"]);
    const nextQuestionStyle = allowedStyles.has(data.nextQuestionStyle) ? data.nextQuestionStyle : "technical";

    res.json({
      evaluation: {
        score: clampNumber(Math.round(data.score), 1, 10, 5),
        feedbackSummary: cleanText(data.feedbackSummary, 600),
        strength: cleanText(data.strength, 400),
        improvementTip: cleanText(data.improvementTip, 400),
      },
      shouldFollowUp: resolvedShouldFollowUp,
      followUpReason: cleanText(data.followUpReason, 240),
      interviewComplete,
      transitionNote: cleanText(data.transitionNote, 360),
      nextQuestion: interviewComplete ? "" : candidateNextQuestion,
      nextTopicFocus: interviewComplete
        ? ""
        : cleanText(data.nextTopicFocus, 100) || (resolvedShouldFollowUp ? currentTopicFocus : suggestedNextTopic || "General Competency"),
      nextQuestionStyle,
      nextMainQuestionNumber: resolvedShouldFollowUp || interviewComplete ? mainQuestionNumber : mainQuestionNumber + 1,
    });
  } catch (err) {
    sendApiError(res, err, "Unable to process your answer right now. Please try again.");
  }
});

// ---------------------------------------------------------------------------
// 3. POST /api/interview/report
// Generates a complete interview performance report & personalized action plan
// ---------------------------------------------------------------------------
interface ReportApiOutput {
  overallScore: number;
  readinessLevel: string;
  executiveSummary: string;
  categories: Array<{
    name: string;
    score: number;
    summary: string;
  }>;
  strengths: string[];
  weaknesses: string[];
  questionReviews: Array<{
    questionNumber: number;
    question: string;
    answerSummary: string;
    score: number;
    keyTakeaway: string;
    idealApproach: string;
  }>;
  improvementPlan: Array<{
    title: string;
    focusArea: string;
    priority: "High" | "Medium" | "Low";
    timeframe: string;
    action: string;
    practiceExercise: string;
  }>;
}

app.post("/api/interview/report", async (req: Request, res: Response) => {
  try {
    const role = cleanText(req.body?.role, 120);
    const experienceLevel = cleanText(req.body?.experienceLevel, 60);
    const interviewType = cleanText(req.body?.interviewType, 60);
    const skills = cleanText(req.body?.skills, 400);
    const rawTranscript: unknown[] = Array.isArray(req.body?.transcript) ? req.body.transcript : [];

    if (!role || rawTranscript.length === 0) {
      res.status(400).json({ error: "Cannot generate a report without a completed interview transcript." });
      return;
    }

    const formattedTranscript = rawTranscript
      .slice(0, 24)
      .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item: Record<string, unknown>, idx: number) => {
        const q = cleanText(item.question, 600);
        const a = cleanText(item.answer, 1500);
        const topic = cleanText(item.topicFocus, 100);
        const isFollow = Boolean(item.isFollowUp);
        const evalObj = item.evaluation && typeof item.evaluation === "object" ? (item.evaluation as Record<string, unknown>) : undefined;
        const score = evalObj?.score;
        return `Turn ${idx + 1} (${isFollow ? "Follow-up" : "Main"} · ${topic || "General"} · Turn score: ${score ?? "N/A"}/10)\nQuestion: ${q}\nCandidate Answer: ${a}`;
      })
      .join("\n\n");

    const systemInstruction = [
      "You are InterviewAce AI, a senior career coach evaluating a completed mock interview.",
      "Produce an honest, grounded, encouraging Performance Report tailored to the candidate's actual answers.",
      "Do not inflate scores for short, vague, or inaccurate answers. Base every score strictly on the transcript evidence.",
      "Provide exactly 5 performance categories:",
      "1. Technical & Role Knowledge",
      "2. Communication & Clarity",
      "3. Answer Structure",
      "4. Relevance & Completeness",
      "5. Problem Solving & Examples",
      "Each category score is from 0 to 100. overallScore should closely reflect the average of those 5 category scores.",
      "Create a practical, personalized 7-day improvementPlan with exactly 7 concrete daily action items labeled timeframe 'Day 1' through 'Day 7', prioritized High/Medium/Low, grounded directly in the candidate's actual interview strengths and gaps.",
    ].join(" ");

    const input = [
      `Job Role: ${role}`,
      `Experience Level: ${experienceLevel}`,
      `Interview Type: ${interviewType}`,
      skills ? `Requested Skills / Topics: ${skills}` : "",
      `Total Q&A Turns Completed: ${rawTranscript.length}`,
      "",
      "Full Interview Transcript:",
      formattedTranscript,
    ]
      .filter(Boolean)
      .join("\n");

    const schema = {
      type: "object",
      properties: {
        overallScore: { type: "integer", description: "Overall performance score from 0 to 100." },
        readinessLevel: {
          type: "string",
          description: "Short readiness label like Interview Ready, Strong Foundation, Developing Confidence, or Early Practice Stage.",
        },
        executiveSummary: {
          type: "string",
          description: "2-3 sentence supportive overall summary grounded in the transcript.",
        },
        categories: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              score: { type: "integer" },
              summary: { type: "string" },
            },
            required: ["name", "score", "summary"],
          },
        },
        strengths: {
          type: "array",
          items: { type: "string" },
          description: "3-4 concrete strengths observed in the answers.",
        },
        weaknesses: {
          type: "array",
          items: { type: "string" },
          description: "3-4 specific areas needing improvement.",
        },
        questionReviews: {
          type: "array",
          items: {
            type: "object",
            properties: {
              questionNumber: { type: "integer" },
              question: { type: "string" },
              answerSummary: { type: "string" },
              score: { type: "integer" },
              keyTakeaway: { type: "string" },
              idealApproach: { type: "string" },
            },
            required: ["questionNumber", "question", "answerSummary", "score", "keyTakeaway", "idealApproach"],
          },
        },
        improvementPlan: {
          type: "array",
          description: "Exactly 7 daily action items covering Day 1 through Day 7.",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              focusArea: { type: "string" },
              priority: { type: "string", enum: ["High", "Medium", "Low"] },
              timeframe: { type: "string", description: "Day label such as Day 1, Day 2, ..., Day 7." },
              action: { type: "string" },
              practiceExercise: { type: "string" },
            },
            required: ["title", "focusArea", "priority", "timeframe", "action", "practiceExercise"],
          },
        },
      },
      required: [
        "overallScore",
        "readinessLevel",
        "executiveSummary",
        "categories",
        "strengths",
        "weaknesses",
        "questionReviews",
        "improvementPlan",
      ],
    };

    const data = await callGeminiJson<ReportApiOutput>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: "medium",
      label: "the interview performance report",
    });

    const sanitizedCategories = (Array.isArray(data.categories) ? data.categories : []).slice(0, 5).map((c) => ({
      name: cleanText(c.name, 80),
      score: clampNumber(Math.round(c.score), 0, 100, 50),
      summary: cleanText(c.summary, 300),
    }));

    const computedOverall = sanitizedCategories.length
      ? Math.round(sanitizedCategories.reduce((sum, c) => sum + c.score, 0) / sanitizedCategories.length)
      : clampNumber(Math.round(data.overallScore), 0, 100, 50);

    res.json({
      overallScore: computedOverall,
      readinessLevel: cleanText(data.readinessLevel, 60) || "Developing Confidence",
      executiveSummary: cleanText(data.executiveSummary, 800),
      categories: sanitizedCategories,
      strengths: (Array.isArray(data.strengths) ? data.strengths : []).slice(0, 5).map((s) => cleanText(s, 300)).filter(Boolean),
      weaknesses: (Array.isArray(data.weaknesses) ? data.weaknesses : []).slice(0, 5).map((w) => cleanText(w, 300)).filter(Boolean),
      questionReviews: (Array.isArray(data.questionReviews) ? data.questionReviews : []).slice(0, 20).map((r, i) => ({
        questionNumber: clampNumber(Math.round(r.questionNumber), 1, 30, i + 1),
        question: cleanText(r.question, 600),
        answerSummary: cleanText(r.answerSummary, 400),
        score: clampNumber(Math.round(r.score), 1, 10, 5),
        keyTakeaway: cleanText(r.keyTakeaway, 350),
        idealApproach: cleanText(r.idealApproach, 500),
      })),
      improvementPlan: (Array.isArray(data.improvementPlan) ? data.improvementPlan : []).slice(0, 7).map((item, idx) => ({
        title: cleanText(item.title, 120),
        focusArea: cleanText(item.focusArea, 80),
        priority: item.priority === "High" || item.priority === "Low" ? item.priority : "Medium",
        timeframe: cleanText(item.timeframe, 60) || `Day ${idx + 1}`,
        action: cleanText(item.action, 450),
        practiceExercise: cleanText(item.practiceExercise, 450),
      })),
    });
  } catch (err) {
    sendApiError(res, err, "Unable to generate the performance report. Please try again.");
  }
});

// ---------------------------------------------------------------------------
// 4. POST /api/evaluate
// Evaluates a single interview answer using the consistent 5-category rubric
// ---------------------------------------------------------------------------
interface EvaluatorApiOutput {
  categories: {
    relevance: { score: number; feedback: string };
    clarity: { score: number; feedback: string };
    structure: { score: number; feedback: string };
    technicalAccuracy: { score: number; feedback: string };
    completeness: { score: number; feedback: string };
  };
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  improvedAnswer: string;
  whyBetter: string;
}

app.post("/api/evaluate", async (req: Request, res: Response) => {
  try {
    const role = cleanText(req.body?.role, 120);
    const question = cleanText(req.body?.question, 1000);
    const answer = cleanText(req.body?.answer, 5000);

    if (!role || !question || answer.length < 3) {
      res.status(400).json({ error: "Please provide the job role, interview question, and your answer." });
      return;
    }

    const systemInstruction = [
      "You are InterviewAce AI, a rigorous yet supportive interview answer evaluator.",
      "Score each of the 5 rubric categories independently from 1 to 10 (integers):",
      "1. relevance (Does the answer directly address the question?)",
      "2. clarity (Is the wording clear and easy to follow?)",
      "3. structure (Is the answer logically organized?)",
      "4. technicalAccuracy (Is the information factually/technically accurate for the role? For purely behavioral questions, judge domain credibility and realistic soundness.)",
      "5. completeness (Does it cover essential points and concrete examples?)",
      "For technical questions, prioritize accuracy. For behavioral questions, prioritize relevance, examples, structure, and clarity.",
      "NEVER award high scores simply because an answer is long. Be realistic, fair, and constructive.",
      "Write a genuinely stronger example answer and briefly explain why it scores better.",
    ].join(" ");

    const input = [
      `Job Role: ${role}`,
      `Interview Question: ${question}`,
      `Candidate Answer: ${answer}`,
    ].join("\n\n");

    const categorySchema = {
      type: "object",
      properties: {
        score: { type: "integer", description: "Score from 1 to 10." },
        feedback: { type: "string", description: "Concise 1-sentence justification for this score." },
      },
      required: ["score", "feedback"],
    };

    const schema = {
      type: "object",
      properties: {
        categories: {
          type: "object",
          properties: {
            relevance: categorySchema,
            clarity: categorySchema,
            structure: categorySchema,
            technicalAccuracy: categorySchema,
            completeness: categorySchema,
          },
          required: ["relevance", "clarity", "structure", "technicalAccuracy", "completeness"],
        },
        strengths: { type: "array", items: { type: "string" } },
        weaknesses: { type: "array", items: { type: "string" } },
        suggestions: { type: "array", items: { type: "string" } },
        improvedAnswer: { type: "string" },
        whyBetter: { type: "string" },
      },
      required: ["categories", "strengths", "weaknesses", "suggestions", "improvedAnswer", "whyBetter"],
    };

    const data = await callGeminiJson<EvaluatorApiOutput>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: "low",
      label: "the answer evaluation",
    });

    const cats = data?.categories ?? ({} as Partial<EvaluatorApiOutput["categories"]>);
    const safeCat = (c?: { score?: unknown; feedback?: unknown }) => ({
      score: clampNumber(Math.round(Number(c?.score)), 1, 10, 5),
      feedback: cleanText(c?.feedback, 300),
    });

    const relevance = safeCat(cats.relevance);
    const clarity = safeCat(cats.clarity);
    const structure = safeCat(cats.structure);
    const technicalAccuracy = safeCat(cats.technicalAccuracy);
    const completeness = safeCat(cats.completeness);

    // Consistent deterministic overall score computed on the server
    const rawAverage = (relevance.score + clarity.score + structure.score + technicalAccuracy.score + completeness.score) / 5;
    const overallScore = Math.round(rawAverage * 10) / 10;

    res.json({
      overallScore,
      categories: { relevance, clarity, structure, technicalAccuracy, completeness },
      strengths: (Array.isArray(data.strengths) ? data.strengths : []).slice(0, 5).map((s) => cleanText(s, 300)).filter(Boolean),
      weaknesses: (Array.isArray(data.weaknesses) ? data.weaknesses : []).slice(0, 5).map((w) => cleanText(w, 300)).filter(Boolean),
      suggestions: (Array.isArray(data.suggestions) ? data.suggestions : []).slice(0, 5).map((s) => cleanText(s, 350)).filter(Boolean),
      improvedAnswer: cleanText(data.improvedAnswer, 2000),
      whyBetter: cleanText(data.whyBetter, 700),
    });
  } catch (err) {
    sendApiError(res, err, "Unable to evaluate this answer right now. Please try again.");
  }
});

// ---------------------------------------------------------------------------
// 5. POST /api/star
// Analyzes a behavioral answer using the STAR method without inventing stories
// ---------------------------------------------------------------------------
interface StarComponentOutput {
  status: "Strong" | "Partial" | "Missing";
  extractedText: string;
  feedback: string;
  guidance: string;
}

interface StarApiOutput {
  overallReadiness: number;
  situation: StarComponentOutput;
  task: StarComponentOutput;
  action: StarComponentOutput;
  result: StarComponentOutput;
  missingOrWeakSummary: string;
  improvedSample: string;
  convincingTips: string[];
  measurableResultIdeas: string[];
}

app.post("/api/star", async (req: Request, res: Response) => {
  try {
    const question = cleanText(req.body?.question, 1000);
    const answer = cleanText(req.body?.answer, 5000);

    if (!question || answer.length < 3) {
      res.status(400).json({ error: "Please enter both a behavioral interview question and your answer." });
      return;
    }

    const systemInstruction = [
      "You are InterviewAce AI, a supportive and educational behavioral interview coach specializing in the STAR method (Situation, Task, Action, Result).",
      "Analyze ONLY what the student actually wrote in each of the four STAR components.",
      "CRITICAL RULE: Never invent personal experiences, company names, fake projects, or fabricated metrics for the student.",
      "If any detail is missing in the improvedSample, insert clear bracketed placeholders such as [describe the specific task you were assigned] or [insert measurable outcome, e.g. percentage time saved or grade/feedback received].",
      "Keep the tone warm, practical, and easy for a university student or fresh graduate to learn from.",
    ].join(" ");

    const input = [
      `Behavioral Question: ${question}`,
      `Student Answer: ${answer}`,
      "Break down the answer into Situation, Task, Action, and Result. Mark each as Strong, Partial, or Missing. Quote or summarize only what is present under extractedText (say 'Not included in your answer yet.' when missing). Give constructive feedback and guidance for every section, plus a structured improvedSample using bracketed placeholders for any missing real details.",
    ].join("\n\n");

    const starItemSchema = {
      type: "object",
      properties: {
        status: { type: "string", enum: ["Strong", "Partial", "Missing"] },
        extractedText: { type: "string" },
        feedback: { type: "string" },
        guidance: { type: "string" },
      },
      required: ["status", "extractedText", "feedback", "guidance"],
    };

    const schema = {
      type: "object",
      properties: {
        overallReadiness: { type: "integer", description: "STAR completeness score from 0 to 100." },
        situation: starItemSchema,
        task: starItemSchema,
        action: starItemSchema,
        result: starItemSchema,
        missingOrWeakSummary: { type: "string" },
        improvedSample: { type: "string" },
        convincingTips: { type: "array", items: { type: "string" } },
        measurableResultIdeas: { type: "array", items: { type: "string" } },
      },
      required: [
        "overallReadiness",
        "situation",
        "task",
        "action",
        "result",
        "missingOrWeakSummary",
        "improvedSample",
        "convincingTips",
        "measurableResultIdeas",
      ],
    };

    const data = await callGeminiJson<StarApiOutput>({
      systemInstruction,
      input,
      schema,
      thinkingLevel: "low",
      label: "the STAR analysis",
    });

    const sanitizeComponent = (c: StarComponentOutput | undefined): StarComponentOutput => ({
      status: c?.status === "Strong" || c?.status === "Partial" ? c.status : "Missing",
      extractedText: cleanText(c?.extractedText, 800) || "Not included in your answer yet.",
      feedback: cleanText(c?.feedback, 450),
      guidance: cleanText(c?.guidance, 450),
    });

    const situation = sanitizeComponent(data.situation);
    const task = sanitizeComponent(data.task);
    const action = sanitizeComponent(data.action);
    const result = sanitizeComponent(data.result);

    // Ensure readiness aligns consistently with component statuses
    const statusWeight = (s: "Strong" | "Partial" | "Missing") => (s === "Strong" ? 25 : s === "Partial" ? 13 : 0);
    const computedReadiness =
      statusWeight(situation.status) +
      statusWeight(task.status) +
      statusWeight(action.status) +
      statusWeight(result.status);

    res.json({
      overallReadiness: computedReadiness,
      situation,
      task,
      action,
      result,
      missingOrWeakSummary: cleanText(data.missingOrWeakSummary, 600),
      improvedSample: cleanText(data.improvedSample, 2200),
      convincingTips: (Array.isArray(data.convincingTips) ? data.convincingTips : []).slice(0, 5).map((t) => cleanText(t, 300)).filter(Boolean),
      measurableResultIdeas: (Array.isArray(data.measurableResultIdeas) ? data.measurableResultIdeas : []).slice(0, 5).map((t) => cleanText(t, 300)).filter(Boolean),
    });
  } catch (err) {
    sendApiError(res, err, "Unable to analyze this answer right now. Please try again.");
  }
});

// ---------------------------------------------------------------------------
// Unknown API route catch-all (returns JSON 404 instead of SPA index.html)
// ---------------------------------------------------------------------------
app.all("/api/*", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found." });
});

export { app };
export default app;
