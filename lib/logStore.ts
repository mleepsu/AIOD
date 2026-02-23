import { LearningLog } from "./types";

const LOG_KEY = "aiod_learning_logs";

function getStorage() {
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

export function readLogs(): LearningLog[] {
  const storage = getStorage();
  if (!storage) return [];
  const raw = storage.getItem(LOG_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as LearningLog[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendLog(log: LearningLog) {
  const storage = getStorage();
  if (!storage) return;
  const logs = readLogs();
  logs.push(log);
  storage.setItem(LOG_KEY, JSON.stringify(logs));
}

export function clearLogs() {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(LOG_KEY);
}
