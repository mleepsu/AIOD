"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { appendLog, readLogs } from "@/lib/logStore";
import { calculateCDI, calculateCOI, calculateODI } from "@/lib/metrics";
import { evaluateInterventions } from "@/lib/interventions";
import { loadApiKey } from "@/lib/storage";
import { AiCallPurpose, LearningLog } from "@/lib/types";
import { clientDirectGeminiCall } from "@/lib/gemini";
import { levenshteinDistance } from "@/lib/text";

const task = {
  id: "task-reading-1",
  title: "짧은 글 읽고 주장 찾기",
  steps: [
    { id: "step1", title: "핵심 내용 파악", prompt: "글의 핵심 내용을 2문장으로 요약해보세요." },
    { id: "step2", title: "근거 찾기", prompt: "주장을 뒷받침하는 근거를 2개 쓰세요." },
    { id: "step3", title: "추론", prompt: "글쓴이가 왜 이런 주장을 했는지 추론해보세요." }
  ]
};

const quiz = [
  { q: "글의 목적은 무엇인가요?", options: ["설명", "설득", "요약"], answer: "설득" },
  { q: "근거는 몇 개를 찾도록 했나요?", options: ["1개", "2개", "3개"], answer: "2개" },
  { q: "추론 단계의 핵심은?", options: ["암기", "이유 생각", "맞춤법"], answer: "이유 생각" }
];

export default function LearnPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [studentText, setStudentText] = useState("");
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiText, setAiText] = useState("");
  const [purpose, setPurpose] = useState<AiCallPurpose>("IDEA");
  const [useProxy, setUseProxy] = useState(true);
  const [selfExplain, setSelfExplain] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<string[]>(["", "", ""]);
  const previousTextRef = useRef("");

  const currentStep = task.steps[stepIndex];

  const logs = useMemo(() => readLogs(), [stepIndex, aiText, studentText]);
  const metrics = {
    odi: calculateODI(logs),
    coi: calculateCOI(logs),
    cdi: calculateCDI([{ assist: Math.min(5, Math.max(1, Math.ceil(studentText.length / 80))), unassist: 3 }])
  };

  const currentStepLogs = logs.filter(
    (entry) => entry.taskId === task.id && entry.stepId === currentStep.id
  );

  const actions = evaluateInterventions({
    currentStepLogs,
    metrics,
    recentStepPatterns: {
      aiBeforeInputRate: metrics.odi / 100,
      consecutiveAiSteps: 1
    },
    stepCategory: purpose
  });

  const logEvent = (eventType: LearningLog["eventType"], payload: LearningLog["payload"] = {}) => {
    appendLog({
      timestamp: Date.now(),
      taskId: task.id,
      stepId: currentStep.id,
      eventType,
      payload
    });
  };

  useEffect(() => {
    actions.forEach((action) => {
      logEvent("INTERVENTION_TRIGGERED", { message: action.message, type: action.type });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, actions.map((action) => action.type).join(",")]);

  useEffect(() => {
    logEvent("STEP_START", {});
    if (stepIndex === task.steps.length - 1) {
      logEvent("QUIZ_START", {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  const askAi = async () => {
    logEvent("AI_CALL", { textLength: studentText.length, aiUsed: true, aiCallPurpose: purpose });
    try {
      const apiKey = loadApiKey();
      if (!apiKey) {
        setAiText("먼저 홈에서 API Key를 저장해 주세요.");
        return;
      }

      const text = useProxy
        ? await fetch("/api/gemini", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-gemini-api-key": apiKey },
            body: JSON.stringify({ task: currentStep.prompt, studentText, purpose, maxChars: 400 })
          })
            .then(async (res) => {
              const data = await res.json();
              if (!res.ok) throw new Error(data.error?.message ?? "API 호출 실패");
              return data.text as string;
            })
        : await clientDirectGeminiCall({
            apiKey,
            task: currentStep.prompt,
            studentText,
            purpose,
            maxChars: 400
          });

      setAiText(text);
      logEvent("AI_RESULT_SHOWN", { textLength: text.length, mode: "hint" });
    } catch (error) {
      setAiText(error instanceof Error ? error.message : "AI 요청 실패");
    }
  };

  const submitStep = () => {
    logEvent("STUDENT_SUBMIT", { textLength: studentText.length, aiUsed: aiText.length > 0 });
    if (aiText && !selfExplain.trim()) {
      alert("AI를 사용했다면, 왜 이 답을 선택했는지 1문장 설명해야 합니다.");
      return;
    }
    setStudentText("");
    setAiText("");
    setSelfExplain("");
    if (stepIndex < task.steps.length - 1) {
      setStepIndex((v) => v + 1);
    }
  };

  const submitQuiz = () => {
    const correct = quiz.reduce((sum, item, i) => (item.answer === quizAnswers[i] ? sum + 1 : sum), 0);
    logEvent("QUIZ_SUBMIT", { score: correct, total: quiz.length });
    alert(`퀴즈 점수: ${correct}/${quiz.length}`);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">학습 화면</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded border bg-white p-4">
          <h2 className="font-semibold">{currentStep.title}</h2>
          <p className="mt-2 text-sm">{currentStep.prompt}</p>
        </section>
        <section className="rounded border bg-white p-4">
          <h2 className="font-semibold">학생 작성</h2>
          <textarea
            className="mt-2 h-40 w-full rounded border p-2"
            value={studentText}
            onChange={(e) => {
              setStudentText(e.target.value);
              logEvent("STUDENT_INPUT", {
                textLength: e.target.value.length,
                editDistance: levenshteinDistance(previousTextRef.current, e.target.value)
              });
              previousTextRef.current = e.target.value;
            }}
          />
          <label className="mt-2 block text-xs">
            자기설명(필수 조건일 수 있음)
            <input
              className="mt-1 w-full rounded border p-2"
              value={selfExplain}
              onChange={(e) => setSelfExplain(e.target.value)}
            />
          </label>
        </section>
      </div>

      <section className="rounded border bg-white p-4">
        <button
          className="rounded border px-3 py-2"
          onClick={() => {
            setAiPanelOpen((v) => !v);
            logEvent("AI_OPEN", {});
          }}
        >
          AI 패널 {aiPanelOpen ? "닫기" : "열기"}
        </button>
        {aiPanelOpen && (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <select className="rounded border p-2" value={purpose} onChange={(e) => setPurpose(e.target.value as AiCallPurpose)}>
                <option value="IDEA">IDEA</option>
                <option value="REASONING">REASONING</option>
                <option value="STRUCTURE">STRUCTURE</option>
                <option value="LANGUAGE">LANGUAGE</option>
                <option value="CHECK">CHECK</option>
              </select>
              <label className="flex items-center gap-1">
                <input checked={useProxy} onChange={(e) => setUseProxy(e.target.checked)} type="checkbox" />
                Proxy 모드 사용
              </label>
              <button className="rounded bg-blue-600 px-3 py-2 text-white" onClick={askAi}>
                AI 힌트 요청
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded bg-slate-100 p-2 text-sm">{aiText}</pre>
          </div>
        )}
      </section>

      <section className="rounded border bg-amber-50 p-4">
        <h3 className="font-semibold">실시간 개입</h3>
        <ul className="list-disc pl-5 text-sm">
          {actions.map((action) => (
            <li key={action.type}>{action.message}</li>
          ))}
        </ul>
      </section>

      <div className="flex gap-2">
        <button className="rounded bg-slate-900 px-3 py-2 text-white" onClick={submitStep}>
          다음 단계
        </button>
      </div>

      {stepIndex === task.steps.length - 1 && (
        <section className="rounded border bg-white p-4">
          <h3 className="font-semibold">무-AI 미니퀴즈</h3>
          {quiz.map((item, i) => (
            <div className="mt-2" key={item.q}>
              <p className="text-sm">{item.q}</p>
              <select
                className="rounded border p-2"
                value={quizAnswers[i]}
                onChange={(e) => {
                  const next = [...quizAnswers];
                  next[i] = e.target.value;
                  setQuizAnswers(next);
                }}
              >
                <option value="">선택</option>
                {item.options.map((op) => (
                  <option key={op}>{op}</option>
                ))}
              </select>
            </div>
          ))}
          <button className="mt-3 rounded border px-3 py-2" onClick={submitQuiz}>
            퀴즈 제출
          </button>
        </section>
      )}
    </div>
  );
}
