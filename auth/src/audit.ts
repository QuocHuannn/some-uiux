/** Admin actions recorded in the `admin_audit` table. */
export type AuditAction =
  | "set-role"
  | "ban-user"
  | "unban-user"
  | "revoke-user-sessions"
  | "remove-user"
  | "revoke-session"
  | "export";

export interface AuditEntry {
  action: AuditAction;
  actorId: string | null;
  actorEmail: string | null;
  targetId: string | null;
  targetEmail: string | null;
  detail: Record<string, unknown> | null;
}

/** The insert for one audit entry, so callers can run it alone or in a batch with the action itself. */
export function auditStatement(db: D1Database, e: AuditEntry): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO "admin_audit" ("action", "actorId", "actorEmail", "targetId", "targetEmail", "detail", "createdAt")
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
    )
    .bind(e.action, e.actorId, e.actorEmail, e.targetId, e.targetEmail, e.detail ? JSON.stringify(e.detail) : null, Date.now());
}

/** Better Auth admin endpoints the Worker logs after a 2xx answer, by path under /api/auth. */
export const AUDITED_AUTH_PATHS: Record<string, AuditAction> = {
  "/admin/set-role": "set-role",
  "/admin/ban-user": "ban-user",
  "/admin/unban-user": "unban-user",
  "/admin/revoke-user-sessions": "revoke-user-sessions",
  "/admin/remove-user": "remove-user",
};

/** What a Better Auth admin request will record: its detail from the body, read before the request runs. */
export function auditDetail(action: AuditAction, body: Record<string, unknown> | null): Record<string, unknown> | null {
  if (action === "set-role") return { role: body?.role ?? null };
  if (action === "ban-user") {
    return {
      reason: typeof body?.banReason === "string" ? body.banReason : null,
      expiresIn: typeof body?.banExpiresIn === "number" ? body.banExpiresIn : null,
    };
  }
  return null;
}
