"use client";

import { HeroStatement } from "@/components/ui/some-uiux/blocks/marketing/hero-statement";
import { STATEMENT_STRIP } from "./_statement-strip";

export const title = "Statement, centred";
export const flush = true;

export default function HeroStatementCentredExample() {
  return (
    <HeroStatement
      as="h2"
      align="center"
      title="A support agent that asks before it spends"
      lead="Nova reads each ticket, checks the policy and drafts the reply. Anything that moves money waits for your OK."
      primary={{ label: "Start free", href: "#/sign-up" }}
      secondary={{ label: "See how approvals work", href: "#/docs" }}
      command="npm i @northwind/agents"
      strip={STATEMENT_STRIP}
    />
  );
}
