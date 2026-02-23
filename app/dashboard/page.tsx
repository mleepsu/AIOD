"use client";

import { useMemo } from "react";
import { readLogs } from "@/lib/logStore";
import { calculateCDI, calculateCOI, calculateODI, movingAverage } from "@/lib/metrics";

export default function DashboardPage() {
  const logs = useMemo(() => readLogs(), []);

  const sessions = logs.slice(-70);
  const odiSeries = movingAverage(sessions.map((_, i) => calculateODI(sessions.slice(0, i + 1))), 7);
  const coiSeries = movingAverage(sessions.map((_, i) => calculateCOI(sessions.slice(0, i + 1))), 7);
  const cdiSeries = movingAverage(
    sessions.map((_, i) => calculateCDI([{ assist: 4, unassist: Math.max(1, 4 - (i % 3)) }])),
    7
  );

  const latestInterventions = logs
    .filter((log) => log.eventType === "INTERVENTION_TRIGGERED")
    .slice(-5)
    .reverse();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">대시보드</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="ODI (7회 MA)" value={odiSeries.at(-1) ?? 0} />
        <MetricCard label="COI (7회 MA)" value={coiSeries.at(-1) ?? 0} />
        <MetricCard label="CDI (7회 MA)" value={cdiSeries.at(-1) ?? 0} />
      </div>
      <section className="rounded border bg-white p-4">
        <h2 className="font-semibold">최근 개입 기록</h2>
        {latestInterventions.length === 0 ? (
          <p className="text-sm text-slate-600">기록이 없습니다.</p>
        ) : (
          <ul className="list-disc pl-5 text-sm">
            {latestInterventions.map((log) => (
              <li key={log.timestamp}>{new Date(log.timestamp).toLocaleString()} - {String(log.payload.message ?? "개입")}</li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded border bg-emerald-50 p-4 text-sm">
        <h2 className="font-semibold">개선 팁</h2>
        <ul className="list-disc pl-5">
          <li>AI를 열기 전 내 생각을 2문장으로 작성해 보세요.</li>
          <li>REASONING 단계에서는 스스로 이유를 먼저 적고 힌트만 요청하세요.</li>
          <li>AI 답변을 그대로 쓰지 말고, 내 말로 다시 설명해 보세요.</li>
        </ul>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border bg-white p-4">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="text-2xl font-bold">{value.toFixed(1)}</p>
    </div>
  );
}
