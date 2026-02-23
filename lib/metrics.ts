import { LearningLog } from "./types";

const clamp = (n: number) => Math.max(0, Math.min(100, n));

function groupByStep(logs: LearningLog[]) {
  return logs.reduce<Record<string, LearningLog[]>>((acc, log) => {
    const key = `${log.taskId}:${log.stepId}`;
    acc[key] = acc[key] ? [...acc[key], log] : [log];
    return acc;
  }, {});
}

export function calculateODI(logs: LearningLog[]): number {
  const stepGroups = Object.values(groupByStep(logs));
  if (stepGroups.length === 0) return 0;

  const aiCalls = logs.filter((log) => log.eventType === "AI_CALL").length;
  const aiCallsPerStep = aiCalls / stepGroups.length;

  const firstAiCount = stepGroups.filter((stepLogs) => {
    const sorted = [...stepLogs].sort((a, b) => a.timestamp - b.timestamp);
    const firstStudentInput = sorted.find((entry) => entry.eventType === "STUDENT_INPUT");
    const firstAiCall = sorted.find((entry) => entry.eventType === "AI_CALL");
    if (!firstAiCall) return false;
    if (!firstStudentInput) return true;
    return firstAiCall.timestamp < firstStudentInput.timestamp;
  }).length;

  const aiFirstActionRate = firstAiCount / stepGroups.length;
  return clamp(aiCallsPerStep * 40 + aiFirstActionRate * 60);
}

const corePurposes = new Set(["REASONING", "STRUCTURE"]);

export function calculateCOI(logs: LearningLog[]): number {
  const aiCallLogs = logs.filter((log) => log.eventType === "AI_CALL");
  if (aiCallLogs.length === 0) return 0;

  const weightedUsage = aiCallLogs.reduce((acc, log) => {
    const isCore = corePurposes.has(String(log.payload.aiCallPurpose));
    return acc + (isCore ? 1.6 : 1);
  }, 0);

  const maxPossible = aiCallLogs.length * 1.6;
  return clamp((weightedUsage / maxPossible) * 100);
}

export type PerformanceEntry = { assist: number; unassist: number };

function normalizeFiveScale(value: number) {
  return clamp(((value - 1) / 4) * 100);
}

export function calculateCDI(entries: PerformanceEntry[]): number {
  if (entries.length === 0) return 0;
  const values = entries.map((entry) => {
    const assistN = normalizeFiveScale(entry.assist);
    const unassistN = normalizeFiveScale(entry.unassist);
    return Math.max(0, assistN - unassistN);
  });
  return clamp(values.reduce((sum, v) => sum + v, 0) / values.length);
}

export function movingAverage(values: number[], windowSize: number): number[] {
  if (windowSize <= 0) return values;
  return values.map((_, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const segment = values.slice(start, index + 1);
    return segment.reduce((sum, v) => sum + v, 0) / segment.length;
  });
}
