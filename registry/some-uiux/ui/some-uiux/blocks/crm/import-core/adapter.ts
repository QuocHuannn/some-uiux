import { CONTACT_FIELDS } from "./fields";
import { DEMO_MEMBERS, DEMO_RECORDS } from "./samples";
import type { ExistingMatch, ImportPlan, ImportResult, JobProgress, MatchKey, Member, NotImported, Rec, TargetField, UndoPreview, UndoReport } from "./types";
import { phoneKey } from "./values";

/**
 * import-core / adapter: your backend, as the import sees it. `memoryImportAdapter` is a working one in memory:
 * it finds matches among its contacts, writes a plan in phases at a pace, and can cancel and undo honestly.
 */
export interface ImportAdapter {
  /** The fields of a contact. */
  fields(): Promise<TargetField[]>;
  /** Who can own contacts. */
  members(): Promise<Member[]>;
  /** Contacts that are already there, for each unit of the file (one key per unit, by its first line). */
  findMatches(keys: MatchKey[], signal?: AbortSignal): Promise<ExistingMatch[]>;
  /** The contacts behind the matches. */
  records(ids: string[], signal?: AbortSignal): Promise<Record<string, Rec>>;
  /** Start writing a plan. Resolves with the job id. */
  start(plan: ImportPlan, info: { source: string }): Promise<string>;
  progress(job: string): Promise<JobProgress>;
  /** The outcome, once progress says done or cancelled. */
  result(job: string): Promise<ImportResult>;
  /** Stop writing. What is written stays written. */
  cancel?(job: string): Promise<void>;
  /** What an undo would remove, put back and keep. */
  previewUndo?(job: string): Promise<UndoPreview>;
  undo?(job: string, opts: { removeEdited: boolean }): Promise<UndoReport>;
}

export interface MemoryAdapterOptions {
  fields?: TargetField[];
  members?: Member[];
  /** The contacts that are already there. */
  records?: Rec[];
  /** Milliseconds per written contact. A function is read at each start, so a switch takes effect on the next import. Default 7. */
  pace?: number | (() => number);
  /** Milliseconds a lookup takes. A function is read at each call. Default 120. */
  latency?: number | (() => number);
  /** True when a teammate has edited the imported contacts since: read when the undo is previewed. */
  teammateEdits?: () => boolean;
  /** A reason to refuse a contact, or null to accept it. */
  refuse?: (values: Record<string, string>) => string | null;
}

export interface MemoryImportAdapter extends ImportAdapter {
  /** The contacts now, by id. */
  store: Map<string, Rec>;
}

interface Job {
  plan: ImportPlan;
  startedAt: number;
  pace: number;
  stoppedAt?: number;
  settled?: ImportResult;
  created: string[];
  updated: { id: string; before: { values: Record<string, string>; owner?: string } }[];
  edited?: { created: Set<string>; updated: Set<string> };
  undone?: boolean;
}

const CHECKING = 280;
const FINISHING = 240;
const read = (v: number | (() => number) | undefined, fallback: number) => (typeof v === "function" ? v() : (v ?? fallback));

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const abort = () => reject(new DOMException("Aborted", "AbortError"));
  if (signal?.aborted) abort();
  else {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), abort()), { once: true });
  }
  return promise;
}

/** An import backend that lives in memory, for demos and tests. */
export function createMemoryImportAdapter(options: MemoryAdapterOptions = {}): MemoryImportAdapter {
  const store = new Map<string, Rec>((options.records ?? DEMO_RECORDS).map((r) => [r.id, structuredClone(r)]));
  const jobs = new Map<string, Job>();
  let tick = 1;
  let seq = 0;

  const job = (id: string) => {
    const j = jobs.get(id);
    if (!j) throw new Error(`No import job ${id}.`);
    return j;
  };

  const progressOf = (j: Job): JobProgress => {
    const total = j.plan.writes.length;
    const at = (j.stoppedAt ?? Date.now()) - j.startedAt;
    const writing = total * j.pace;
    const done = Math.min(total, Math.max(0, Math.floor((at - CHECKING) / j.pace)));
    if (j.stoppedAt !== undefined) return { phase: "cancelled", done, total };
    if (at < CHECKING) return { phase: "checking", done: 0, total };
    if (at < CHECKING + writing) return { phase: "writing", done, total };
    if (at < CHECKING + writing + FINISHING) return { phase: "finishing", done: total, total };
    return { phase: "done", done: total, total };
  };

  /** Write the first `progress.done` contacts of the plan, once. */
  const settle = (j: Job): ImportResult => {
    if (j.settled) return j.settled;
    const { done } = progressOf(j);
    const failed: NotImported[] = [];
    j.plan.writes.slice(0, done).forEach((w) => {
      const refusal = options.refuse?.(w.values);
      if (refusal) return void failed.push({ line: w.lines[0], reason: refusal });
      if (w.op === "create") {
        const id = `m-${++seq}`;
        store.set(id, { id, values: { ...w.values, ...(j.plan.tag && { tag: j.plan.tag }) }, ...(w.owner ? { owner: w.owner } : {}), updatedAt: tick++ });
        j.created.push(id);
        return;
      }
      const rec = w.recordId ? store.get(w.recordId) : undefined;
      if (!rec) return void failed.push({ line: w.lines[0], reason: "The contact is gone." });
      const before = { values: Object.fromEntries(Object.keys(w.values).map((k) => [k, rec.values[k] ?? ""])), owner: rec.owner };
      Object.assign(rec.values, w.values);
      if (w.owner) rec.owner = w.owner;
      rec.updatedAt = tick++;
      j.updated.push({ id: rec.id, before });
    });
    // Stopped: the rest of the plan was never written, and the error file says so.
    if (j.stoppedAt !== undefined) for (const w of j.plan.writes.slice(done)) for (const line of w.lines) failed.push({ line, reason: "Not written: the import was stopped" });
    j.settled = {
      created: j.created.length,
      updated: j.updated.length,
      failed,
      createdIds: [...j.created],
      updatedIds: j.updated.map((u) => u.id),
      skipped: j.plan.skipped,
      held: j.plan.held,
      ...(j.stoppedAt !== undefined && { cancelled: true }),
    };
    return j.settled;
  };

  /** A teammate edits a few imported contacts after the import, once. */
  const edit = (j: Job) => {
    if (!j.edited && options.teammateEdits?.()) {
      j.edited = { created: new Set(j.created.slice(0, 3)), updated: new Set(j.updated.slice(0, 1).map((u) => u.id)) };
      for (const id of [...j.edited.created, ...j.edited.updated]) {
        const rec = store.get(id);
        if (rec) rec.updatedAt = tick++;
      }
    }
    return j.edited ?? { created: new Set<string>(), updated: new Set<string>() };
  };

  return {
    store,
    fields: async () => options.fields ?? CONTACT_FIELDS,
    members: async () => options.members ?? DEMO_MEMBERS,

    async findMatches(keys, signal) {
      await wait(read(options.latency, 120), signal);
      const all = [...store.values()];
      const out: ExistingMatch[] = [];
      for (const key of keys) {
        const tests: [string, (r: Rec) => boolean][] = [
          ["email", (r) => !!key.email && (r.values.email ?? "").toLowerCase() === key.email.toLowerCase()],
          ["phone", (r) => !!key.phone && !!r.values.phone && phoneKey(r.values.phone) === phoneKey(key.phone)],
          ["code", (r) => !!key.code && (r.values.code ?? "").toLowerCase() === key.code.toLowerCase()],
        ];
        for (const [by, test] of tests) {
          const hits = all.filter(test);
          if (!hits.length) continue;
          const seen = hits.filter((r) => !r.restricted);
          out.push({ line: key.line, recordIds: seen.map((r) => r.id), by, ...(seen.length < hits.length && { restricted: true }) });
          break;
        }
      }
      return out;
    },

    async records(ids, signal) {
      await wait(read(options.latency, 120) / 2, signal);
      return Object.fromEntries(ids.flatMap((id) => (store.get(id) && !store.get(id)!.restricted ? [[id, structuredClone(store.get(id)!)]] : [])));
    },

    async start(plan) {
      await wait(read(options.latency, 120));
      const id = `job-${jobs.size + 1}`;
      jobs.set(id, { plan, startedAt: Date.now(), pace: Math.max(1, read(options.pace, 7)), created: [], updated: [] });
      return id;
    },

    async progress(id) {
      const j = job(id);
      const p = progressOf(j);
      if (p.phase === "done" || p.phase === "cancelled") settle(j);
      return p;
    },

    async result(id) {
      const j = job(id);
      if (j.stoppedAt === undefined && progressOf(j).phase !== "done") throw new Error("The import is still running.");
      return settle(j);
    },

    async cancel(id) {
      const j = job(id);
      if (j.stoppedAt === undefined && progressOf(j).phase !== "done") j.stoppedAt = Date.now();
    },

    async previewUndo(id) {
      const j = job(id);
      settle(j);
      await wait(read(options.latency, 120));
      const edited = edit(j);
      return {
        remove: j.created.filter((c) => !edited.created.has(c)).length,
        restore: j.updated.filter((u) => !edited.updated.has(u.id)).length,
        edited: { created: edited.created.size, updated: edited.updated.size },
      };
    },

    async undo(id, { removeEdited }) {
      const j = job(id);
      settle(j);
      await wait(read(options.latency, 120));
      const edited = edit(j);
      if (j.undone) return { removed: 0, restored: 0, kept: 0 };
      let removed = 0;
      let restored = 0;
      let kept = 0;
      for (const c of j.created) {
        if (edited.created.has(c) && !removeEdited) kept++;
        else if (store.delete(c)) removed++;
      }
      for (const u of j.updated) {
        const rec = store.get(u.id);
        if (!rec) continue;
        if (edited.updated.has(u.id) && !removeEdited) kept++;
        else {
          Object.assign(rec.values, u.before.values);
          rec.owner = u.before.owner;
          restored++;
        }
      }
      j.undone = true;
      return { removed, restored, kept };
    },
  };
}

/** A working adapter in memory, with the demo team and a few contacts that are already there. */
export const memoryImportAdapter: MemoryImportAdapter = createMemoryImportAdapter();
