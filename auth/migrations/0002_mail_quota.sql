-- Daily counters for sign-in emails: one row per address (key = HMAC of the address) and one for the whole service.
create table "mail_quota" ("key" text not null primary key, "day" text not null, "count" integer not null);
