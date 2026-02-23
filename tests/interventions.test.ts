import { describe, expect, it } from "vitest";
import { evaluateInterventions } from "@/lib/interventions";

describe("interventions", () => {
  it("returns delay and hint mode for high risk", () => {
    const actions = evaluateInterventions({
      currentStepLogs: [],
      metrics: { odi: 80, coi: 70, cdi: 45 },
      recentStepPatterns: { aiBeforeInputRate: 0.7, consecutiveAiSteps: 2 },
      stepCategory: "IDEA"
    });

    expect(actions.map((a) => a.type)).toContain("DELAY_GATE");
    expect(actions.map((a) => a.type)).toContain("HINT_MODE_FORCED");
  });

  it("requires self explanation after AI call", () => {
    const actions = evaluateInterventions({
      currentStepLogs: [
        {
          timestamp: 1,
          taskId: "t1",
          stepId: "s1",
          eventType: "AI_CALL",
          payload: {}
        }
      ],
      metrics: { odi: 20, coi: 20, cdi: 0 },
      recentStepPatterns: { aiBeforeInputRate: 0.1, consecutiveAiSteps: 1 },
      stepCategory: "REASONING"
    });
    expect(actions.map((a) => a.type)).toContain("SELF_EXPLANATION_REQUIRED");
    expect(actions.map((a) => a.type)).toContain("STAGE_CONSTRAINT");
  });
});
