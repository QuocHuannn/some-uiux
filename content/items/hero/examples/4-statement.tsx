"use client";

import { HeroStatement } from "@/components/ui/some-uiux/blocks/marketing/hero-statement";
import { STATEMENT_STRIP } from "./_statement-strip";

export const title = "Statement";
export const flush = true;

export default function HeroStatementExample() {
  return (
    <HeroStatement
      as="h2"
      eyebrow={{ badge: "New", label: "Approvals on every refund", href: "#/changelog" }}
      title="A support agent that asks before it spends"
      lead="Nova reads each ticket, checks the policy and drafts the reply. Anything that moves money waits for your OK."
      primary={{ label: "Start free", href: "#/sign-up" }}
      secondary={{ label: "See how approvals work", href: "#/docs" }}
      command="npm i @northwind/agents"
      strip={STATEMENT_STRIP}
    />
  );
}
