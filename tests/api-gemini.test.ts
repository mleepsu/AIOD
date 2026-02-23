import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const generateContent = vi.fn();

vi.mock("@google/generative-ai", () => {
  return {
    GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
      getGenerativeModel: () => ({ generateContent })
    }))
  };
});

describe("POST /api/gemini", () => {
  beforeEach(() => {
    generateContent.mockReset();
  });

  it("returns 401 when key missing", async () => {
    const { POST } = await import("@/app/api/gemini/route");
    const req = new NextRequest("http://localhost/api/gemini", {
      method: "POST",
      body: JSON.stringify({ task: "x", purpose: "IDEA" }),
      headers: { "Content-Type": "application/json" }
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 for invalid key style errors", async () => {
    generateContent.mockRejectedValueOnce(new Error("401 invalid api key"));
    const { POST } = await import("@/app/api/gemini/route");
    const req = new NextRequest("http://localhost/api/gemini", {
      method: "POST",
      body: JSON.stringify({ task: "x", purpose: "IDEA" }),
      headers: { "Content-Type": "application/json", "x-gemini-api-key": "bad" }
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 429 on quota errors", async () => {
    generateContent.mockRejectedValueOnce(new Error("429 quota"));
    const { POST } = await import("@/app/api/gemini/route");
    const req = new NextRequest("http://localhost/api/gemini", {
      method: "POST",
      body: JSON.stringify({ task: "x", purpose: "IDEA" }),
      headers: { "Content-Type": "application/json", "x-gemini-api-key": "k" }
    });
    const res = await POST(req);
    expect(res.status).toBe(429);
  });
});
