import type { ComplianceStandard, DataRegion, Subprocessor, TrustControlArea, TrustPoint } from "@/components/ui/some-uiux/trust-section/trust-section";

/** Standards by name, as plain text: no certification marks. */
export const STANDARDS: ComplianceStandard[] = [
  { name: "SOC 2 Type II", detail: "Audited every year by an independent firm. Last report covers Oct 2025 to Sep 2026." },
  { name: "ISO 27001", detail: "Certified for the whole platform, including model hosting." },
  { name: "GDPR", detail: "Data processing agreement on every plan; EU hosting available." },
  { name: "HIPAA", detail: "Business associate agreement on the Enterprise plan." },
  { name: "CCPA", detail: "We don't sell personal information or use it for advertising." },
  { name: "ISO 42001", status: "in-progress", detail: "AI management system audit under way, expected Q2 2027." },
];

export const POINTS: TrustPoint[] = [
  { title: "Your data never trains a model", description: "Prompts, files and outputs are excluded from training by contract, for us and for every model provider we route to." },
  { title: "An audit trail for every agent action", description: "Each tool call, approval and data access is logged with who, what and when, and kept for up to seven years." },
  { title: "Encryption you can hold the key to", description: "AES-256 at rest and TLS 1.3 in transit, with customer-managed keys on Enterprise." },
];

export const AREAS: TrustControlArea[] = [
  {
    area: "Data protection",
    controls: [
      { name: "Encryption at rest", description: "AES-256 on every store, including vector indexes and logs." },
      { name: "Encryption in transit", description: "TLS 1.3 between clients, services and model providers." },
      { name: "Customer-managed keys", description: "Bring your own key from your cloud's key service." },
      { name: "Zero data retention with providers", description: "Providers process requests without storing them." },
      { name: "PII redaction in traces", description: "Names, emails and card numbers masked before storage." },
      { name: "Field-level deletion", inPlace: false, description: "Delete one field across every trace that holds it." },
    ],
  },
  {
    area: "Access",
    controls: [
      { name: "Single sign-on (SAML, OIDC)" },
      { name: "SCIM provisioning", description: "Users and groups follow your identity provider." },
      { name: "Role-based permissions", description: "Down to which tools an agent may call." },
      { name: "Quarterly access reviews" },
    ],
  },
  {
    area: "Infrastructure",
    controls: [
      { name: "Isolated tenants", description: "Every workspace runs in its own network namespace." },
      { name: "Annual penetration test", description: "By an outside firm; summary on request." },
      { name: "99.95% uptime target", description: "Status history is public." },
      { name: "Backups every hour", description: "Kept 35 days, restored and tested monthly." },
    ],
  },
  {
    area: "AI and models",
    controls: [
      { name: "No training on customer data" },
      { name: "Prompt-injection screening", description: "Tool output is scanned before an agent acts on it." },
      { name: "Human approval for risky actions", description: "Payments, deletes and outbound email wait for a person." },
      { name: "Model cards for every model offered" },
      { name: "Bias evaluations per release", inPlace: false },
    ],
  },
];

export const REGIONS: DataRegion[] = [
  { name: "United States", detail: "Virginia and Oregon", isDefault: true },
  { name: "European Union", detail: "Frankfurt and Dublin" },
  { name: "United Kingdom", detail: "London" },
  { name: "Asia Pacific", detail: "Sydney and Tokyo" },
];

export const SUBPROCESSORS: Subprocessor[] = [
  { name: "Cloud provider A", purpose: "Hosting and storage", location: "United States, EU" },
  { name: "Model provider A", purpose: "Language model inference", location: "United States" },
  { name: "Model provider B", purpose: "Language model inference (EU)", location: "EU (Frankfurt)" },
  { name: "Email service", purpose: "Transactional email", location: "United States" },
  { name: "Support desk", purpose: "Customer support tickets", location: "EU (Dublin)" },
];
