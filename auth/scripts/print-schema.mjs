// Prints the SQL Better Auth expects for this Worker's plugins (admin + magic link), compiled for SQLite/D1.
// Use it to write the next migration after upgrading better-auth or adding a plugin:
//   node scripts/print-schema.mjs
import { DatabaseSync } from "node:sqlite";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin, magicLink } from "better-auth/plugins";

const auth = betterAuth({
  database: new DatabaseSync(":memory:"),
  secret: "schema-only-secret-schema-only-secret",
  baseURL: "http://localhost",
  telemetry: { enabled: false },
  plugins: [admin(), magicLink({ sendMagicLink() {} })],
});
const { compileMigrations } = await getMigrations(auth.options);
console.log(await compileMigrations());
