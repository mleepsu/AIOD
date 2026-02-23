import { GoogleGenerativeAI } from "@google/generative-ai";
import { AiCallPurpose } from "./types";

const MODEL = "gemini-3-flash-preview";

const systemInstruction = `당신은 초등학교 6학년~중학교 1학년 학습을 돕는 튜터입니다.
절대 정답을 직접 완성해서 주지 마세요.
질문, 힌트, 단서, 오류 찾기 중심으로 안내하세요.
학생이 먼저 시도하도록 유도하세요(예: '네 생각은 뭐야?').
유해/부적절 콘텐츠는 거절하세요.
응답은 짧고 명확하게 유지하세요.`;

export function buildPrompt(task: string, studentText: string, purpose: AiCallPurpose) {
  return `과제:\n${task}\n\n학생 작성:\n${studentText || "(아직 없음)"}\n\n요청 유형: ${purpose}\n\n정답 대신 힌트 중심으로 도와줘.`;
}

export async function clientDirectGeminiCall(params: {
  apiKey: string;
  task: string;
  studentText: string;
  purpose: AiCallPurpose;
  maxChars?: number;
}) {
  const genAI = new GoogleGenerativeAI(params.apiKey);
  const model = genAI.getGenerativeModel({ model: MODEL, systemInstruction });
  const result = await model.generateContent(buildPrompt(params.task, params.studentText, params.purpose));
  const text = result.response.text();
  return text.slice(0, params.maxChars ?? 500);
}

export { MODEL, systemInstruction };
