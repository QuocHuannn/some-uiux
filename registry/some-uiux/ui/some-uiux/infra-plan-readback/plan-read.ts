/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/infra-plan-readback/plan.ts @51b9077. Rewritten: actions it does not know are listed as unknown (the source dropped them, so they read as "no change"), `forget` is its own action, addresses with dotted keys keep their type, prototype keys and odd shapes are read as data, and the reasons are our own words. */

/**
 * Pure reader for `terraform show -json <planfile>` (and OpenTofu's identical format). It never throws: anything it cannot
 * read becomes an error or an `unknown` change, never a quieter "nothing happens".
 */

/** What a change does. `forget` drops the resource from state without destroying it (Terraform 1.7+ `removed` blocks). */
export type PlanAction = "create" | "update" | "replace" | "destroy" | "forget" | "unknown";

export interface PlanForcedBy {
  path: string;
  before?: string;
  after?: string;
  sensitive: boolean;
}

export interface PlanChange {
  address: string;
  type: string;
  action: PlanAction;
  /** For replace: create-first (create_before_destroy) or destroy-first, which leaves a gap. */
  order?: "create-first" | "destroy-first";
  /** Holds data that a destroy or replace throws away. */
  stateful: boolean;
  /** Attribute paths that force a replacement, with before → after unless sensitive. */
  forcedBy: PlanForcedBy[];
  /** Why Terraform plans it, in words, from `action_reason`. */
  reason?: string;
  /** Extra consequences read from the prior state (force_destroy, skip_final_snapshot, deletion_protection). */
  notes: string[];
  importing: boolean;
  movedFrom?: string;
  /** The deposed key when the change is to an older copy left by create_before_destroy. */
  deposed?: string;
  /** For `unknown`: the raw actions, so a person can see what the tool did not recognise. */
  rawActions?: string[];
}

export interface PlanReadback {
  ok: boolean;
  error?: string;
  changes: PlanChange[];
  counts: Record<PlanAction, number> & { import: number; moved: number };
  /** `errored: true` or `applyable: false`. */
  notApplyable: boolean;
  /** var.environment / env / stage / environment_name when the plan carries one as a string. */
  environmentVar?: { name: string; value: string };
  /** Terraform or OpenTofu version that wrote the plan, when present. */
  version?: string;
}

/** Resource types whose destroy loses data. Extend with `statefulTypes` or replace the test with `isStateful`. */
export const STATEFUL_TYPES: readonly string[] = [
  "aws_db_instance", "aws_rds_cluster", "aws_rds_cluster_instance", "aws_docdb_cluster", "aws_neptune_cluster", "aws_redshift_cluster",
  "aws_dynamodb_table", "aws_s3_bucket", "aws_ebs_volume", "aws_efs_file_system", "aws_fsx_lustre_file_system", "aws_elasticache_cluster",
  "aws_elasticache_replication_group", "aws_memorydb_cluster", "aws_opensearch_domain", "aws_elasticsearch_domain", "aws_kinesis_stream",
  "aws_sqs_queue", "aws_kms_key", "aws_secretsmanager_secret", "aws_backup_vault", "aws_ecr_repository", "aws_glacier_vault",
  "google_sql_database_instance", "google_sql_database", "google_storage_bucket", "google_compute_disk", "google_bigquery_dataset",
  "google_bigquery_table", "google_spanner_instance", "google_spanner_database", "google_filestore_instance", "google_redis_instance",
  "google_kms_crypto_key", "google_firestore_database", "google_bigtable_instance", "google_secret_manager_secret",
  "azurerm_storage_account", "azurerm_storage_container", "azurerm_mssql_database", "azurerm_mssql_server", "azurerm_postgresql_flexible_server",
  "azurerm_mysql_flexible_server", "azurerm_cosmosdb_account", "azurerm_managed_disk", "azurerm_key_vault", "azurerm_redis_cache",
  "kubernetes_persistent_volume_claim", "kubernetes_persistent_volume", "kubernetes_persistent_volume_claim_v1", "kubernetes_persistent_volume_v1",
  "digitalocean_database_cluster", "digitalocean_volume", "digitalocean_spaces_bucket", "cloudflare_r2_bucket", "cloudflare_d1_database",
];

const REASONS: Record<string, string> = {
  replace_because_tainted: "It is marked tainted, so it is rebuilt.",
  replace_because_cannot_update: "An attribute changed that the provider cannot change in place.",
  replace_by_request: "Someone asked for it with -replace.",
  replace_by_triggers: "Something listed in its replace_triggered_by changed.",
  delete_because_no_resource_config: "Its block is gone from the configuration.",
  delete_because_no_module: "The module it lived in is gone from the configuration.",
  delete_because_wrong_repetition: "Its key no longer fits the resource's count or for_each.",
  delete_because_count_index: "count went below its index.",
  delete_because_each_key: "Its key is no longer in for_each.",
  delete_because_no_move_target: "It was moved to an address that does not exist.",
  read_because_config_unknown: "It can only be read during apply.",
};

const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const record = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const step = (cur: unknown, key: string | number): unknown => {
  if (Array.isArray(cur)) return typeof key === "number" ? cur[key] : undefined;
  return cur && typeof cur === "object" && own(cur, String(key)) ? (cur as Record<string, unknown>)[key] : undefined;
};
const at = (value: unknown, path: (string | number)[]) => path.reduce<unknown>(step, value);

/** True when the value or anything inside it (to a bounded depth) is marked `true`. */
const hasMark = (v: unknown, depth = 0): boolean => v === true || (depth < 32 && !!v && typeof v === "object" && Object.values(v).some((x) => hasMark(x, depth + 1)));

/**
 * True when the path, or any block above it, is marked `true` in a `*_sensitive` / `after_unknown` tree. With `strict`, a
 * marker tree whose shape stops matching the path (an object where the path indexes a list, or a list too short) counts
 * as marked when it holds any marker there, since it cannot prove this path is not the sensitive one. A key missing from
 * an object is normal: Terraform leaves non-sensitive attributes out.
 */
function marked(tree: unknown, path: (string | number)[], strict = false) {
  let cur = tree;
  if (cur === true) return true;
  for (const key of path) {
    const next = step(cur, key);
    if (next === true) return true;
    if (next === undefined) {
      const mismatch = Array.isArray(cur) ? typeof key !== "number" || key >= cur.length : !!cur && typeof cur === "object" && typeof key === "number";
      return strict && mismatch && hasMark(cur);
    }
    cur = next;
  }
  return false;
}

const show = (v: unknown) => {
  if (v === undefined) return undefined;
  let text: string;
  try {
    text = JSON.stringify(v) ?? String(v);
  } catch {
    text = String(v);
  }
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
};

/** The resource type from an address: `module.a["x.y"].aws_db_instance.main["k.v"]` → `aws_db_instance`. */
export function typeFromAddress(address: string): string {
  const parts = String(address).replace(/\["(?:[^"\\]|\\.)*"\]|\[\d+\]/g, "").split(".");
  if (parts[0] === "data") parts.shift();
  while (parts[0] === "module" && parts.length > 2) parts.splice(0, 2);
  return parts.length >= 2 ? parts[parts.length - 2] : "";
}

/** One action for an `actions` array. Anything containing "delete" deletes; actions it does not know are `unknown`. */
export function actionOf(actions: unknown): { action?: PlanAction; order?: PlanChange["order"]; raw: string[] } {
  const list = Array.isArray(actions) ? actions.map((a) => String(a)) : [];
  const known = new Set(["no-op", "read", "create", "update", "delete", "forget"]);
  if (!Array.isArray(actions) || list.length === 0 || list.some((a) => !known.has(a))) return { action: "unknown", raw: list };
  const del = list.indexOf("delete");
  const create = list.indexOf("create");
  if (del >= 0 && create >= 0) return { action: "replace", order: create < del ? "create-first" : "destroy-first", raw: list };
  if (del >= 0) return { action: "destroy", raw: list };
  if (list.includes("forget")) return { action: "forget", raw: list };
  if (create >= 0) return { action: "create", raw: list };
  if (list.includes("update")) return { action: "update", raw: list };
  return { raw: list };
}

const pathText = (path: (string | number)[]) => path.map((s, i) => (typeof s === "number" ? `[${s}]` : i ? `.${s}` : s)).join("");

/** Reads a plan given as text (BOM and CRLF fine) or as the parsed object. Never throws. */
export function readPlan(input: unknown, options: { statefulTypes?: readonly string[]; isStateful?: (type: string) => boolean } = {}): PlanReadback {
  const counts = { create: 0, update: 0, replace: 0, destroy: 0, forget: 0, unknown: 0, import: 0, moved: 0 };
  const fail = (error: string): PlanReadback => ({ ok: false, error, changes: [], counts, notApplyable: true });
  let parsed: unknown;
  if (typeof input === "string") {
    const text = input.replace(/^\uFEFF/, "").trim();
    if (!text) return fail("Paste the output of terraform show -json <planfile>.");
    try {
      parsed = JSON.parse(text);
    } catch {
      return fail(/^\s*(Terraform|OpenTofu) (used|will perform)|^\s*[~+-] resource /m.test(text) ? "This is the human-readable plan. Run terraform show -json <planfile> and paste that instead." : "This is not valid JSON. Use the output of terraform show -json <planfile>.");
    }
  } else parsed = input;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("This is not a plan object. Use the output of terraform show -json <planfile>.");
  const plan = parsed as Record<string, unknown>;
  const version = typeof plan.format_version === "string" ? plan.format_version : "";
  if (version && !/^1\.\d+$/.test(version)) return fail(`Plan format ${version.slice(0, 20)} is not supported (this reads 1.x).`);
  // A plan with nothing to do may leave resource_changes out, but it still has planned_values; state has values instead.
  if (!own(plan, "resource_changes") && !own(plan, "planned_values"))
    return fail(own(plan, "values") ? "This is state (terraform show -json without a plan file), not a plan." : "No resource_changes here. Use the output of terraform show -json <planfile>.");
  const rcs = plan.resource_changes ?? [];
  if (!Array.isArray(rcs)) return fail("resource_changes is not a list. Use the output of terraform show -json <planfile>.");

  const stateful = new Set([...STATEFUL_TYPES, ...(options.statefulTypes ?? [])]);
  const changes: PlanChange[] = [];
  for (const raw of rcs) {
    const rc = record(raw);
    if (rc.mode === "data") continue;
    const change = record(rc.change);
    const { action, order, raw: rawActions } = actionOf(change.actions);
    const importing = !!change.importing;
    const movedFrom = typeof rc.previous_address === "string" ? rc.previous_address : undefined;
    if (importing) counts.import++;
    if (movedFrom) counts.moved++;
    if (!action) continue;
    counts[action]++;
    const address = typeof rc.address === "string" && rc.address ? rc.address : "(resource without an address)";
    const type = typeof rc.type === "string" && rc.type ? rc.type : typeFromAddress(address);
    const forcedBy: PlanForcedBy[] =
      action === "replace" && Array.isArray(change.replace_paths)
        ? change.replace_paths
            .filter((p): p is (string | number)[] => Array.isArray(p) && p.length > 0 && p.every((s) => typeof s === "string" || typeof s === "number"))
            .slice(0, 20)
            .map((path) => {
              // Plan JSON carries sensitive values in clear text; any marker above or below the path hides it.
              const sensitive = [change.before_sensitive, change.after_sensitive].some((tree) => marked(tree, path, true) || hasMark(at(tree, path)));
              const unknown = marked(change.after_unknown, path);
              return { path: pathText(path), sensitive, before: sensitive ? undefined : show(at(change.before, path)), after: sensitive || unknown ? undefined : show(at(change.after, path)) };
            })
        : [];
    const notes: string[] = [];
    const before = record(change.before);
    if (action === "destroy" || action === "replace") {
      if (before.force_destroy === true) notes.push("force_destroy is on: everything inside is deleted with it.");
      if (before.skip_final_snapshot === true) notes.push("skip_final_snapshot is on: no snapshot is taken first.");
      if (before.deletion_protection === true) notes.push("deletion_protection is on, so the apply stops partway, possibly after other changes already ran.");
    }
    const isStateful = options.isStateful ? options.isStateful(type) : stateful.has(type);
    changes.push({
      address,
      type,
      action,
      order,
      // An unrecognised action on a data-holding type is treated as a loss until a person says otherwise.
      stateful: isStateful,
      forcedBy,
      reason: typeof rc.action_reason === "string" && own(REASONS, rc.action_reason) ? REASONS[rc.action_reason] : undefined,
      notes,
      importing,
      movedFrom,
      deposed: typeof rc.deposed === "string" ? rc.deposed : undefined,
      rawActions: action === "unknown" ? rawActions : undefined,
    });
  }

  // Rows that need their own tick come first (data stores, then actions it does not know), so they sit above the fold.
  const rank = (c: PlanChange) => (isLoss(c) ? (c.stateful ? 0 : c.action === "unknown" ? 1 : 2) : c.action === "forget" ? 3 : c.action === "update" ? 4 : 5);
  changes.sort((a, b) => rank(a) - rank(b));
  const vars = record(plan.variables);
  const envName = ["environment", "env", "stage", "environment_name"].find((n) => own(vars, n) && typeof record(vars[n]).value === "string");
  const tf = typeof plan.terraform_version === "string" ? plan.terraform_version.slice(0, 20) : undefined;
  return {
    ok: true,
    changes,
    counts,
    notApplyable: plan.errored === true || plan.applyable === false,
    environmentVar: envName ? { name: envName, value: String(record(vars[envName]).value) } : undefined,
    version: tf,
  };
}

/** Destroys, replacements and anything the reader did not recognise: the rows that need a person's yes. */
export const isLoss = (c: PlanChange) => c.action === "destroy" || c.action === "replace" || c.action === "unknown";

/** True for "prod", "eu-prod-2", "production", "live", "prd"; false for "nonprod", "pre-prod", "preprod", "not-live". */
export function isProductionName(name: string) {
  const words = String(name ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return words.some((w, i) => /^(prod|prd|production|live)\d*$/.test(w) && !/^(pre|non|not|no)$/.test(words[i - 1] ?? ""));
}
