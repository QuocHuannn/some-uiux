-- Admin actions. Actor and target emails are copied in and there are no foreign keys, so an entry outlives the
-- accounts it names (a removed user stays readable in the log). "detail" is JSON or null.
create table "admin_audit" (
  "id" integer primary key autoincrement,
  "action" text not null,
  "actorId" text,
  "actorEmail" text,
  "targetId" text,
  "targetEmail" text,
  "detail" text,
  "createdAt" integer not null
);
create index "admin_audit_createdAt_idx" on "admin_audit" ("createdAt", "id");
