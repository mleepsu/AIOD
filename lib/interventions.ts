import { LearningLog } from "./types";

export type InterventionAction = {
  type: "DELAY_GATE" | "HINT_MODE_FORCED" | "STAGE_CONSTRAINT" | "SELF_EXPLANATION_REQUIRED";
  message: string;
  meta?: Record<string, string | number | boolean>;
};

export type InterventionInput = {
  currentStepLogs: LearningLog[];
  metrics: { odi: number; coi: number; cdi: number };
  recentStepPatterns: { aiBeforeInputRate: number; consecutiveAiSteps: number };
  stepCategory?: "IDEA" | "REASONING" | "STRUCTURE" | "LANGUAGE" | "CHECK";
};

export function evaluateInterventions(input: InterventionInput): InterventionAction[] {
  const actions: InterventionAction[] = [];
  const hasAiCall = input.currentStepLogs.some((entry) => entry.eventType === "AI_CALL");

  if (input.metrics.odi >= 65 || input.recentStepPatterns.aiBeforeInputRate >= 0.5) {
    actions.push({
      type: "DELAY_GATE",
      message: "AI 사용 전 30초 동안 내 생각 2문장을 먼저 입력해 주세요.",
      meta: { lockSeconds: 30, minSentences: 2 }
    });
  }

  if (input.metrics.coi >= 60 || input.metrics.cdi >= 40) {
    actions.push({
      type: "HINT_MODE_FORCED",
      message: "현재 단계에서는 정답 대신 질문/힌트만 제공합니다.",
      meta: { mode: "hint" }
    });
  }

  if (input.stepCategory === "REASONING" && hasAiCall) {
    actions.push({
      type: "STAGE_CONSTRAINT",
      message: "추론 단계에서는 직접 답안을 만들고, AI는 힌트만 요청하세요.",
      meta: { blocked: true }
    });
  }

  if (hasAiCall) {
    actions.push({
      type: "SELF_EXPLANATION_REQUIRED",
      message: "제출 전에 왜 이 답을 선택했는지 1문장으로 설명해 주세요.",
      meta: { minSentences: 1 }
    });
  }

  return actions;
}
