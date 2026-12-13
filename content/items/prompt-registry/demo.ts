import type { PromptRecord } from "@/components/ui/some-uiux/prompt-registry/prompt-registry";

/** A support-reply prompt with seven versions; production on v6, staging on v7. */

const SYSTEM_V1 = "You are the support assistant for {{product}}. Answer the customer's question politely.";
const SYSTEM_V3 = "You are the support assistant for {{product}}. Answer the customer's question in a friendly, short way.\nIf you are not sure, say so and offer to pass it to a person.";
const SYSTEM_V5 = "You are the support assistant for {{product}}. Answer in a friendly, short way: three sentences at most.\nIf you are not sure, say so and offer to pass it to a person.\nNever promise a date for a fix.";
const SYSTEM_V6 = "You are the support assistant for {{product}}. Answer in a friendly, short way: three sentences at most.\nIf you are not sure, say so and offer to pass it to a person.\nNever promise a date for a fix.\nRefunds above {{refund_limit}} always go to a person.";
const SYSTEM_V7 = "You are the support assistant for {{product}}. Answer in the customer's language, friendly and short: three sentences at most.\nIf you are not sure, say so and offer to pass it to a person.\nNever promise a date for a fix, and never repeat card numbers.\nRefunds above {{refund_limit}} always go to a person.";
const USER = "Customer plan: {{plan}}\nCustomer message:\n{{message}}";

export const PROMPT: PromptRecord = {
  id: "support-reply",
  name: "Support reply",
  versions: [
    { version: 1, author: "Mara Lind", createdAt: "2026-10-02T09:14:00Z", commitMessage: "First version", model: "Atlas 4", temperature: 0.7, messages: [{ role: "system", content: SYSTEM_V1 }, { role: "user", content: "{{message}}" }], metrics: { calls: 18_240, costUsd: 91.2, score: 0.61, latencyMs: 2840 } },
    { version: 2, author: "Mara Lind", createdAt: "2026-10-09T15:40:00Z", commitMessage: "Pass the plan to the model", model: "Atlas 4", temperature: 0.7, messages: [{ role: "system", content: SYSTEM_V1 }, { role: "user", content: USER }], metrics: { calls: 22_910, costUsd: 119.1, score: 0.66, latencyMs: 2910 } },
    { version: 3, author: "Jun Okafor", createdAt: "2026-10-21T11:02:00Z", commitMessage: "Shorter answers, hand off when unsure", model: "Atlas 4", temperature: 0.5, messages: [{ role: "system", content: SYSTEM_V3 }, { role: "user", content: USER }], metrics: { calls: 40_380, costUsd: 165.6, score: 0.74, latencyMs: 2210 } },
    { version: 4, author: "Jun Okafor", createdAt: "2026-11-03T08:30:00Z", commitMessage: "Try the smaller model", model: "Atlas 4 Mini", temperature: 0.5, messages: [{ role: "system", content: SYSTEM_V3 }, { role: "user", content: USER }], metrics: { calls: 6_120, costUsd: 4.9, score: 0.68, latencyMs: 980 } },
    { version: 5, author: "Mara Lind", createdAt: "2026-11-14T13:25:00Z", commitMessage: "No promised fix dates", model: "Atlas 4", temperature: 0.4, messages: [{ role: "system", content: SYSTEM_V5 }, { role: "user", content: USER }], metrics: { calls: 51_700, costUsd: 201.6, score: 0.81, latencyMs: 2050 } },
    { version: 6, author: "Priya Raman", createdAt: "2026-11-28T10:10:00Z", commitMessage: "Refund limit goes to a person", model: "Atlas 4", temperature: 0.4, labels: ["production"], messages: [{ role: "system", content: SYSTEM_V6 }, { role: "user", content: USER }], metrics: { calls: 128_450, costUsd: 514.0, score: 0.84, latencyMs: 2080 } },
    { version: 7, author: "Priya Raman", createdAt: "2026-12-10T16:48:00Z", commitMessage: "Reply in the customer's language; no card numbers", model: "Atlas 4", temperature: 0.3, labels: ["staging"], messages: [{ role: "system", content: SYSTEM_V7 }, { role: "user", content: USER }], metrics: { calls: 3_420, costUsd: 13.0, score: 0.89, latencyMs: 1960 } },
  ],
};
