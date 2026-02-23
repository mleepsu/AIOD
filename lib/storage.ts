const KEY_NAME = "aiod_gemini_api_key";
const PERSIST_MODE = "aiod_key_persist_mode";

export type PersistMode = "session" | "local";

function isBrowser() {
  return typeof window !== "undefined";
}

export function saveApiKey(key: string, mode: PersistMode) {
  if (!isBrowser()) return;
  if (mode === "local") {
    localStorage.setItem(KEY_NAME, key);
    localStorage.setItem(PERSIST_MODE, mode);
    sessionStorage.removeItem(KEY_NAME);
  } else {
    sessionStorage.setItem(KEY_NAME, key);
    localStorage.removeItem(KEY_NAME);
    localStorage.setItem(PERSIST_MODE, mode);
  }
}

export function loadApiKey() {
  if (!isBrowser()) return "";
  return sessionStorage.getItem(KEY_NAME) ?? localStorage.getItem(KEY_NAME) ?? "";
}

export function loadPersistMode(): PersistMode {
  if (!isBrowser()) return "session";
  const value = localStorage.getItem(PERSIST_MODE);
  return value === "local" ? "local" : "session";
}
