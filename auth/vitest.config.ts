import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { startFakeSmtp } from "./test/fake-smtp.ts";

export default defineConfig(async () => {
  const migrations = await readD1Migrations("./migrations");
  const { smtpPort, httpPort } = await startFakeSmtp();
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            TEST_SMTP_PORT: String(smtpPort),
            TEST_SMTP_INBOX: `http://127.0.0.1:${httpPort}/`,
            BETTER_AUTH_URL: "http://localhost",
            BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
            TRUSTED_ORIGINS: "",
            ADMIN_EMAILS: "admin@example.com,ops@example.com",
            MAIL_DAILY_CAP: "",
            DEV_OUTBOX: "1",
            GITHUB_CLIENT_ID: "",
            GITHUB_CLIENT_SECRET: "",
            GOOGLE_CLIENT_ID: "",
            GOOGLE_CLIENT_SECRET: "",
            SMTP_HOST: "",
            SMTP_PORT: "",
            SMTP_USER: "",
            SMTP_PASS: "",
            SMTP_FROM: "",
            EMAIL_ANY_RECIPIENT: "",
          },
        },
      }),
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
