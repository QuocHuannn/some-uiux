import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clientOf, kitFile } from "../src/hits";
import worker from "../src/index";
import { ORIGIN, call, signIn } from "./harness";

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const today = () => new Date().toISOString().slice(0, 10);

const post = (body: unknown, init: { cookie?: string; ip?: string; headers?: Record<string, string> } = {}) =>
  call("/api/hits", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), cookie: init.cookie, ip: init.ip, headers: { "user-agent": BROWSER, ...init.headers } });

async function total(type: string, key = "", detail = ""): Promise<number> {
  const row = await env.DB.prepare(`SELECT "n" FROM "hits" WHERE "day" = ?1 AND "type" = ?2 AND "key" = ?3 AND "detail" = ?4`).bind(today(), type, key, detail).first<{ n: number }>();
  return row?.n ?? 0;
}

describe("anonymous totals", () => {
  it("adds up a day's visits without a session, a cookie or anything about the visitor", async () => {
    for (let i = 0; i < 3; i++) {
      const res = await post({ type: "kit_view", key: "kit-add-up", detail: "start" });
      expect(res.status).toBe(204);
      expect(res.headers.get("set-cookie")).toBeNull();
    }
    await post({ type: "kit_view", key: "kit-add-up", detail: "outside" });
    expect(await total("kit_view", "kit-add-up", "start")).toBe(3);
    expect(await total("kit_view", "kit-add-up", "outside")).toBe(1);
    const row = await env.DB.prepare(`SELECT * FROM "hits" WHERE "key" = 'kit-add-up' LIMIT 1`).first();
    expect(Object.keys(row!).sort()).toEqual(["day", "detail", "key", "n", "type"]);
  });

  it("loses none of several visits at once", async () => {
    await Promise.all(Array.from({ length: 12 }, () => post({ type: "item_view", key: "at-once" })));
    expect(await total("item_view", "at-once")).toBe(12);
  });

  it.each([
    ["an unknown type", { type: "page_view", key: "x" }],
    ["a type only the Worker counts", { type: "kit_fetch", key: "kit-x", detail: "install:tool" }],
    ["an extra field", { type: "item_view", key: "x", email: "a@b.c" }],
    ["a missing key", { type: "item_view" }],
    ["a key that is not a slug", { type: "item_view", key: "<script>" }],
    ["an item sent as a kit", { type: "kit_view", key: "dot-ripple", detail: "start" }],
    ["a made-up source", { type: "kit_view", key: "kit-x", detail: "https://example.com/private" }],
    ["a detail where none belongs", { type: "item_view", key: "x", detail: "start" }],
    ["a key where none belongs", { type: "start_view", key: "x", detail: "home" }],
    ["a vote in free text", { type: "kit_vote", key: "kit-x", detail: "Call me on 0123" }],
    ["a type from the prototype", { type: "constructor" }],
    ["a list", []],
    ["broken JSON", "{"],
  ])("refuses %s", async (_name, body) => {
    expect((await post(body)).status).toBe(400);
  });

  it("takes posts from the site itself only, small and as JSON", async () => {
    const good = { type: "item_view", key: "guarded" };
    expect((await post(good, { headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await post(good, { headers: { "content-type": "text/plain" } })).status).toBe(415);
    expect((await post({ ...good, pad: "x".repeat(2000) })).status).toBe(413);
    expect((await call("/api/hits")).status).toBe(404);
    expect(await total("item_view", "guarded")).toBe(0);
  });

  it("does not count crawlers, release checks or browsers that ask not to be tracked", async () => {
    const good = { type: "item_view", key: "left-out" };
    for (const [name, value] of [
      ["user-agent", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
      ["user-agent", `${BROWSER} some-uiux-check`],
      ["sec-gpc", "1"],
    ])
      expect((await post(good, { headers: { [name]: value } })).status).toBe(204);
    expect(await total("item_view", "left-out")).toBe(0);
  });

  it("stops counting one address past its limit", async () => {
    for (let i = 0; i < 70; i++) expect((await post({ type: "item_view", key: "flooded" }, { ip: "203.0.113.9" })).status).toBe(204);
    const n = await total("item_view", "flooded");
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(60);
  });

  it("counts a sign-up only with the session of an account made minutes ago", async () => {
    await post({ type: "sign_up", detail: "kit" });
    expect(await total("sign_up", "", "kit")).toBe(0);
    const { cookie } = await signIn("new-from-kit@example.com");
    await post({ type: "sign_up", detail: "kit" }, { cookie });
    expect(await total("sign_up", "", "kit")).toBe(1);
    await env.DB.prepare(`UPDATE "user" SET "createdAt" = ?1 WHERE "email" = 'new-from-kit@example.com'`).bind(new Date(Date.now() - 3_600_000).toISOString()).run();
    await post({ type: "sign_up", detail: "kit" }, { cookie });
    expect(await total("sign_up", "", "kit")).toBe(1);
  });
});

describe("kit files", () => {
  afterEach(() => vi.restoreAllMocks());

  /** Asks the Worker for a file whose origin answers `answer`. */
  async function get(path: string, answer: Response, init: RequestInit = {}, bindings: Env = env) {
    const origin = vi.spyOn(globalThis, "fetch").mockResolvedValue(answer);
    const ctx = createExecutionContext();
    const request = new Request(`${ORIGIN}${path}`, { ...init, headers: { "user-agent": "node", "cf-connecting-ip": "198.51.100.77", ...(init.headers as Record<string, string>) } });
    const res = await worker.fetch(request, bindings, ctx);
    await waitOnExecutionContext(ctx);
    expect(origin).toHaveBeenLastCalledWith(request);
    return res;
  }

  it("passes the origin's answer on as it is and counts the download", async () => {
    const answer = Response.json({ name: "kit-passed-on" }, { headers: { etag: 'W/"abc"', "cache-control": "no-cache" } });
    const res = await get("/r/kit-passed-on.json", answer);
    expect(res).toBe(answer);
    expect(await res.json()).toEqual({ name: "kit-passed-on" });
    expect(await total("kit_fetch", "kit-passed-on", "install:tool")).toBe(1);
  });

  it("counts one install once, though the CLI fetches its file three times", async () => {
    for (let i = 0; i < 3; i++) await get("/r/kit-one-install.json", new Response("file"));
    await get("/r/kit-one-install-items.json", new Response("file"));
    expect(await total("kit_fetch", "kit-one-install", "install:tool")).toBe(1);
    expect(await total("kit_fetch", "kit-one-install", "items:tool")).toBe(1);
    await get("/r/kit-one-install.json", new Response("file"), { headers: { "cf-connecting-ip": "198.51.100.78" } });
    expect(await total("kit_fetch", "kit-one-install", "install:tool")).toBe(2);
  });

  it("does not count a file that is not there, or a HEAD", async () => {
    expect((await get("/r/kit-absent.json", new Response("no", { status: 404 }))).status).toBe(404);
    await get("/r/kit-absent.json", new Response(null), { method: "HEAD" });
    expect(await total("kit_fetch", "kit-absent", "install:tool")).toBe(0);
  });

  it("still serves the file when counting fails", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...env, DB: { prepare: () => { throw new Error("D1 is down"); } } as unknown as D1Database };
    const res = await get("/r/kit-db-down.json", new Response("file"), {}, broken);
    expect(await res.text()).toBe("file");
    expect(quiet).toHaveBeenCalled();
  });

  it("knows the kit behind each address, and who asks", () => {
    expect(kitFile("/r/kit-night-glow.json")).toEqual({ key: "kit-night-glow", what: "install" });
    expect(kitFile("/r/kit-night-glow-items.json")).toEqual({ key: "kit-night-glow", what: "items" });
    expect(kitFile("/kits/md/night-glow.prompt.md")).toEqual({ key: "kit-night-glow", what: "prompt" });
    expect(kitFile("/kits/md/night-glow.md")).toEqual({ key: "kit-night-glow", what: "page" });
    expect(kitFile("/kits.json")).toEqual({ key: "kits", what: "list" });
    expect(kitFile("/r/button.json")).toBeNull();

    expect(clientOf("node-fetch")).toBe("tool");
    expect(clientOf("")).toBe("tool");
    expect(clientOf(BROWSER)).toBe("browser");
    expect(clientOf("Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)")).toBe("agent");
    expect(clientOf("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot")).toBe("agent");
    expect(clientOf("Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)")).toBe("crawler");
  });
});

interface Kits {
  days: number;
  since: string | null;
  start: { views: number; picks: number; from: Record<string, number>; perDay: number[] };
  kits: { id: string; views: number; from: Record<string, number>; prompts: number; commands: number; people: number; stopped: number; fetches: Record<string, number>; shares: number; reports: number; perDay: number[] }[];
  compare: Record<"kits" | "items", { views: number; taken: number }>;
  signUps: { total: number; from: Record<string, number> };
  votes: { what: string; n: number }[];
}

describe("the kits report", () => {
  it("is for admins, and puts visits, copies, stops and downloads of a kit side by side", async () => {
    expect((await call("/api/admin/kits")).status).toBe(401);
    const member = await signIn("kit-reader@example.com");
    expect((await call("/api/admin/kits", { cookie: member.cookie })).status).toBe(403);
    const admin = await signIn("admin@example.com");
    const read = async () => (await (await call("/api/admin/kits?days=7", { cookie: admin.cookie })).json()) as Kits;
    const before = await read();

    const event = (item: string, kind: string, cookie: string) => call("/api/events", { method: "POST", cookie, body: JSON.stringify({ type: "copy_code", item, kind }) });
    for (const kind of ["kit_prompt", "kit_command", "kit_command"]) expect((await event("kit-report", kind, member.cookie)).status).toBe(204);
    expect((await event("dot-ripple", "source", member.cookie)).status).toBe(204);
    // The site leaves its admins' visits out, so their copies must not count either.
    await event("kit-report", "kit_prompt", admin.cookie);

    for (const body of [
      { type: "start_view", detail: "home" },
      { type: "start_pick" },
      { type: "kit_view", key: "kit-report", detail: "start" },
      { type: "kit_view", key: "kit-report", detail: "docs" },
      { type: "gate_shown", key: "kit-report", detail: "kit_command" },
      { type: "gate_shown", key: "dot-ripple", detail: "source" },
      { type: "item_view", key: "dot-ripple" },
      { type: "item_command", key: "dot-ripple" },
      { type: "item_prompt", key: "dot-ripple" },
      { type: "item_prompt", key: "kit-report" },
      { type: "item_prompt", key: "kit-report" },
      { type: "item_command", key: "kit-report" },
      { type: "kit_share", key: "kit-report" },
      { type: "kit_report", key: "kit-report" },
      { type: "kit_vote", key: "kit-report", detail: "sign-in-auth-card" },
      { type: "kit_vote", key: "type-blog", detail: "kit" },
      { type: "kit_vote", key: "type-blog", detail: "kit" },
    ])
      expect((await post(body)).status).toBe(204);

    const after = await read();
    expect(after.since).toBe(today());
    const kit = after.kits.find((k) => k.id === "kit-report")!;
    expect(kit).toMatchObject({ views: 2, from: { start: 1, docs: 1 }, prompts: 3, commands: 3, people: 1, stopped: 1, shares: 1, reports: 1 });
    expect(kit.perDay).toEqual([0, 0, 0, 0, 0, 0, 2]);
    expect(after.start.views - before.start.views).toBe(1);
    expect(after.start.picks - before.start.picks).toBe(1);
    // Two visits; three copies, one stop, and three without an account. For items: one visit; a copy, a stop, a command and a prompt.
    expect(after.compare.kits.views - before.compare.kits.views).toBe(2);
    expect(after.compare.kits.taken - before.compare.kits.taken).toBe(7);
    expect(after.compare.items.views - before.compare.items.views).toBe(1);
    expect(after.compare.items.taken - before.compare.items.taken).toBe(4);
    expect(after.votes.slice(0, 1)).toEqual([{ what: "type-blog:kit", n: 2 }]);

    // A kit is not an item: the Items tab measures the catalogue.
    const items = (await (await call("/api/admin/items?days=7", { cookie: admin.cookie })).json()) as { items: { item: string }[] };
    expect(items.items.map((i) => i.item)).toContain("dot-ripple");
    expect(items.items.map((i) => i.item)).not.toContain("kit-report");
  });
});
