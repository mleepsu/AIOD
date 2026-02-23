import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { MODEL, buildPrompt, systemInstruction } from "@/lib/gemini";
import { AiCallPurpose } from "@/lib/types";

function errorResponse(status: number, message: string) {
  return NextResponse.json({ ok: false, error: { status, message } }, { status });
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get("x-gemini-api-key");
  if (!apiKey) return errorResponse(401, "API 키가 없습니다. 홈에서 키를 입력해 주세요.");

  const body = (await req.json()) as {
    task?: string;
    studentText?: string;
    purpose?: AiCallPurpose;
    maxChars?: number;
  };

  if (!body.task || !body.purpose) {
    return errorResponse(400, "요청 정보가 부족합니다. 과제와 요청 유형을 확인해 주세요.");
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: MODEL, systemInstruction });
    const result = await model.generateContent(
      buildPrompt(body.task, body.studentText ?? "", body.purpose)
    );
    const text = result.response.text().slice(0, body.maxChars ?? 500);

    return NextResponse.json({ ok: true, text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (message.includes("429")) {
      return errorResponse(429, "요청이 많습니다. 잠시 후 다시 시도해 주세요.");
    }
    if (message.includes("401") || message.toLowerCase().includes("api key")) {
      return errorResponse(401, "API 키가 유효하지 않습니다. 키를 다시 확인해 주세요.");
    }
    return errorResponse(502, "Gemini 호출 중 문제가 발생했습니다. 네트워크 상태를 확인해 주세요.");
  }
}
