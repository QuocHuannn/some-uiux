"use client";

import { useRef } from "react";
import { LegalPage, type LegalSection } from "@/components/ui/some-uiux/legal-page/legal-page";

export const title = "Privacy policy";
export const flush = true;

const SECTIONS: LegalSection[] = [
  {
    id: "legal-collect",
    title: "What we collect",
    summary: "Your account details, what you send to agents, and basic usage data. Nothing from your device you didn't give us.",
    body: (
      <>
        <p>We collect the information you give us when you create an account (name, work email, company), the content you send to agents (prompts, files, tool results) and the outputs they produce.</p>
        <p>We also collect usage data: which features you use, run counts, token totals and error rates, tied to your workspace. We don&apos;t collect device contacts, location or browsing history outside our app.</p>
      </>
    ),
  },
  {
    id: "legal-use",
    title: "How we use it",
    summary: "To run your agents, bill you and keep the service safe. Never to train models or sell ads.",
    body: (
      <>
        <p>We use your information to:</p>
        <ul>
          <li>run the agents you configure and show you their results;</li>
          <li>bill you for usage and send service email;</li>
          <li>detect abuse, debug failures and keep the platform secure.</li>
        </ul>
        <p>
          <strong>We do not use your content to train any model</strong>, ours or a provider&apos;s, and we do not sell personal information.
        </p>
      </>
    ),
  },
  {
    id: "legal-share",
    title: "Who we share it with",
    summary: "Only the subprocessors that run the service, under contract, and the model providers you choose.",
    body: (
      <p>
        We share data with subprocessors that host and operate the service, listed with their purpose and location on our <a href="#trust">trust center</a>. When an agent calls a model, the request goes to the provider you selected under a zero-retention agreement.
      </p>
    ),
  },
  {
    id: "legal-keep",
    title: "How long we keep it",
    summary: "Run content for 30 days by default (you can change it), account data while your account is open.",
    body: <p>Run content and traces are kept for 30 days unless you set a different retention in workspace settings (1 to 400 days). Audit logs are kept for up to seven years on Enterprise. When you close your account we delete your data within 30 days, except where the law requires us to keep it.</p>,
  },
  {
    id: "legal-rights",
    title: "Your rights",
    summary: "See, correct, export or delete your data at any time, from settings or by writing to us.",
    body: <p>Depending on where you live, you can ask to access, correct, export, restrict or delete your personal information, and object to how we use it. Most of this is self-serve in settings; for the rest, write to us and we&apos;ll answer within 30 days.</p>,
  },
  {
    id: "legal-changes",
    title: "Changes to this policy",
    body: <p>When we make a material change we&apos;ll email workspace admins at least 30 days before it takes effect. Earlier versions stay available from the link at the top of this page.</p>,
  },
];

export default function LegalPageExample() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div ref={scroller} className="h-[640px] overflow-y-auto">
      <LegalPage
        title="Privacy policy"
        updated="2026-11-03"
        version="Version 4.2"
        history={{ label: "Earlier versions", href: "#legal/privacy/history" }}
        intro={
          <p>
            The short version: we use your data to run the agents you set up, and for nothing else. <strong className="font-semibold">Your content never trains a model.</strong> The summaries below are there to help; the full text is what counts.
          </p>
        }
        sections={SECTIONS}
        container={scroller}
        contact={
          <p>
            Questions about privacy? Write to <a href="mailto:privacy@example.com">privacy@example.com</a>.
          </p>
        }
      />
    </div>
  );
}
