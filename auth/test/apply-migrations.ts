import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type * as Main from "../src/index";

declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: D1Migration[];
      /** The fake SMTP server (test/fake-smtp.ts) and the address listing what it received. */
      TEST_SMTP_PORT: string;
      TEST_SMTP_INBOX: string;
    }
    interface GlobalProps {
      mainModule: typeof Main;
    }
  }
}

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
