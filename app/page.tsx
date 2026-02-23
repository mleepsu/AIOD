"use client";

import { useEffect, useState } from "react";
import { clientDirectGeminiCall } from "@/lib/gemini";
import { loadApiKey, loadPersistMode, PersistMode, saveApiKey } from "@/lib/storage";

export default function HomePage() {
  const [apiKey, setApiKey] = useState("");
  const [mode, setMode] = useState<PersistMode>("session");
  const [status, setStatus] = useState("");

  useEffect(() => {
    setApiKey(loadApiKey());
    setMode(loadPersistMode());
  }, []);

  const onSave = () => {
    saveApiKey(apiKey.trim(), mode);
    setStatus("저장되었습니다.");
  };

  const validate = async () => {
    setStatus("검증 중...");
    try {
      const text = await clientDirectGeminiCall({
        apiKey,
        task: "인사와 함께 1문장 힌트를 주세요.",
        studentText: "",
        purpose: "CHECK",
        maxChars: 100
      });
      setStatus(`유효한 키입니다. 응답: ${text}`);
    } catch {
      setStatus("키 검증에 실패했습니다. 키 또는 네트워크를 확인하세요.");
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">AIOD 학습 도우미</h1>
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="font-semibold">API Key 입력</h2>
        <input
          className="mt-3 w-full rounded border p-2"
          placeholder="Gemini API Key"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
        />
        <div className="mt-3 flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              checked={mode === "session"}
              onChange={() => setMode("session")}
              type="radio"
            />
            세션만
          </label>
          <label className="flex items-center gap-2">
            <input checked={mode === "local"} onChange={() => setMode("local")} type="radio" />
            이 기기에 저장
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <button className="rounded bg-slate-900 px-3 py-2 text-white" onClick={onSave}>
            저장
          </button>
          <button className="rounded border px-3 py-2" onClick={validate}>
            키 유효성 검사
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-700">{status}</p>
      </div>
    </div>
  );
}
