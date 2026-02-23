import { describe, expect, it } from "vitest";
import { calculateCDI, calculateCOI, calculateODI } from "@/lib/metrics";
import { LearningLog } from "@/lib/types";

const baseLog: Omit<LearningLog, "eventType" | "payload" | "timestamp"> = {
  taskId: "t1",
  stepId: "s1"
};

describe("metrics", () => {
  it("calculates ODI higher when AI called before student input", () => {
    const logs: LearningLog[] = [
      { ...baseLog, timestamp: 1, eventType: "AI_CALL", payload: {} },
      { ...baseLog, timestamp: 2, eventType: "STUDENT_INPUT", payload: { textLength: 10 } }
    ];
    expect(calculateODI(logs)).toBeGreaterThan(50);
  });

  it("calculates COI weighted by core purposes", () => {
    const logs: LearningLog[] = [
      { ...baseLog, timestamp: 1, eventType: "AI_CALL", payload: { aiCallPurpose: "REASONING" } },
      { ...baseLog, timestamp: 2, eventType: "AI_CALL", payload: { aiCallPurpose: "LANGUAGE" } }
    ];
    expect(calculateCOI(logs)).toBeCloseTo(81.25, 1);
  });

  it("calculates CDI as assist-unassist positive gap", () => {
    expect(calculateCDI([{ assist: 5, unassist: 2 }, { assist: 4, unassist: 4 }])).toBeCloseTo(37.5, 1);
  });
});
