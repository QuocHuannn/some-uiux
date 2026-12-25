-- Anonymous daily totals: what was opened, copied, shared or downloaded, and how many times that day. No user, session,
-- address or browser is in here, and a row cannot be led back to one visit. "detail" is '' where a type has none.
create table "hits" (
  "day" text not null,
  "type" text not null,
  "key" text not null,
  "detail" text not null default '',
  "n" integer not null default 0,
  primary key ("day", "type", "key", "detail")
) without rowid;
