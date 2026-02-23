export type EventType =
  | "STEP_START"
  | "STUDENT_INPUT"
  | "AI_OPEN"
  | "AI_CALL"
  | "AI_RESULT_SHOWN"
  | "STUDENT_SUBMIT"
  | "QUIZ_START"
  | "QUIZ_SUBMIT"
  | "INTERVENTION_TRIGGERED";

export type AiCallPurpose = "IDEA" | "REASONING" | "STRUCTURE" | "LANGUAGE" | "CHECK";

export type EventPayload = {
  textLength?: number;
  editDistance?: number;
  aiUsed?: boolean;
  mode?: "hint" | "answer-blocked";
  aiCallPurpose?: AiCallPurpose;
  [key: string]: unknown;
};

export type LearningLog = {
  timestamp: number;
  taskId: string;
  stepId: string;
  eventType: EventType;
  payload: EventPayload;
};

export type MetricSnapshot = {
  odi: number;
  coi: number;
  cdi: number;
  calculatedAt: number;
};
