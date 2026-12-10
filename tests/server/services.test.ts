// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const blob = vi.hoisted(() => ({ files: new Map<string, Buffer>(), put: vi.fn(), get: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

const fetchMock = vi.fn();
const problems = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/unused");
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-that-is-long-enough-for-tests");
  fetchMock.mockResolvedValue(new Response("{}"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("email alerts", () => {
  const turnOn = () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("EMAIL_FROM", "site@estora.example");
    vi.stubEnv("EMAIL_TO", "team@estora.example");
  };
  const body = (call = 0) => JSON.parse(fetchMock.mock.calls[call][1].body);

  it("stay off until they are set up", async () => {
    const { announceInquiry, announceError } = await import("@/server/email");
    await announceInquiry();
    await announceError("/");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("tell the team about an inquiry", async () => {
    turnOn();
    await (await import("@/server/email")).announceInquiry();
    const [url, { headers }] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(headers.Authorization).toBe("Bearer test-key");
    expect(body()).toEqual({ from: "site@estora.example", to: "team@estora.example", subject: "New ESTORA inquiry", text: "A new inquiry is waiting: http://localhost:3000/admin/inquiries" });
  });

  it("never get in the way when the email service fails, and never log the key", async () => {
    turnOn();
    const { announceInquiry } = await import("@/server/email");
    fetchMock.mockResolvedValueOnce(new Response("no", { status: 500 }));
    await announceInquiry();
    fetchMock.mockRejectedValueOnce(new Error("test-key"));
    await announceInquiry();
    expect(problems).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(problems.mock.calls)).not.toContain("test-key");
  });

  it("report a broken page at most once an hour", async () => {
    turnOn();
    vi.useFakeTimers({ toFake: ["Date"] });
    const { announceError } = await import("@/server/email");
    await announceError("/properties/[slug]");
    await announceError("/contact");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(body().text).toContain("/properties/[slug]");
    vi.setSystemTime(Date.now() + 61 * 60 * 1000);
    await announceError("/contact");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("need a complete setup", async () => {
    const { parseEnv } = await import("@/server/env");
    const base = { DATABASE_URL: "postgresql://localhost/x", BETTER_AUTH_URL: "http://localhost:3000", BETTER_AUTH_SECRET: "x".repeat(32) };
    const CRON_SECRET = "c".repeat(32);
    expect(() => parseEnv({ ...base, VERCEL: "1" })).toThrow("STORAGE_DRIVER");
    expect(() => parseEnv({ ...base, RESEND_API_KEY: "k" })).toThrow("EMAIL_FROM");
    for (const INQUIRY_KEEP_DAYS of ["0", "6", "-5", "soon", "1.5"]) expect(() => parseEnv({ ...base, CRON_SECRET, INQUIRY_KEEP_DAYS })).toThrow("INQUIRY_KEEP_DAYS");
    expect(() => parseEnv({ ...base, INQUIRY_KEEP_DAYS: "180" })).toThrow("CRON_SECRET");
    expect(parseEnv({ ...base, CRON_SECRET, INQUIRY_KEEP_DAYS: "180" }).INQUIRY_KEEP_DAYS).toBe("180");
  });
});

describe("online photo storage", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  beforeEach(() => {
    vi.stubEnv("STORAGE_DRIVER", "blob");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    blob.files.clear();
    blob.put.mockImplementation(async (name: string, data: Buffer) => void blob.files.set(name, data));
    blob.del.mockImplementation(async (names: string[]) => names.forEach((name) => blob.files.delete(name)));
    blob.get.mockImplementation(async (name: string) => (blob.files.has(name) ? { statusCode: 200, stream: new Response(new Uint8Array(blob.files.get(name)!)).body } : null));
  });

  it("keeps photos private, reads them back and deletes every size", async () => {
    const { readImage, removeImage, saveImage } = await import("@/server/storage");
    const src = await saveImage(id, [640, 1280, 2400].map((width) => ({ width, data: Buffer.from(`size ${width}`) })));
    expect(src).toBe(`/media/${id}`);
    for (const [, , options] of blob.put.mock.calls) expect(options).toMatchObject({ access: "private", token: "test-token" });
    expect(await new Response(await readImage(`${id}-1280.webp`)).text()).toBe("size 1280");
    expect(await readImage(`${id}-999.webp`)).toBeNull();
    expect(await readImage("../secret")).toBeNull();
    await removeImage("https://images.unsplash.com/photo-1");
    await removeImage(src);
    expect(blob.files.size).toBe(0);
    expect(await readImage(`${id}-640.webp`)).toBeNull();
  });
});
