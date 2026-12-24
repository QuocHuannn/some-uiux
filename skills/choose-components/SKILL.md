---
name: some-uiux-choose-components
description: Map a UI job to the right some-uiux item - agents and runs, approvals and review, chat, voice, evals and analytics, operations, coding agents, app screens (auth, settings, billing, CRM, workspace), marketing, backgrounds, effects, text animation and core components. Use before building any screen with some-uiux, or when unsure which item fits.
---

# Choosing some-uiux components

Names below are registry names: install items with `npx shadcn@latest add @some-uiux/<name>` (or `https://someuiux.ventrarocket.vn/r/<name>.json`). The full, current list with one line per item is `https://someuiux.ventrarocket.vn/llms.txt`; read `https://someuiux.ventrarocket.vn/docs/md/<name>.md` before using one.

How to choose:

1. Name the question the screen answers ("what is the agent doing", "what needs my approval", "is quality going up").
2. Find the section below and pick the item that answers it with the least UI.
3. Prefer one kit item over a hand-built copy of it; prefer a block over assembling its parts.
4. Check the item's page for "when not to use".

## A whole site? Look for a kit first

For a new site or a whole page, fetch `https://someuiux.ventrarocket.vn/kits.json`. If it lists a style kit for that kind of site, use the `some-uiux-style-kits` skill: its items, colours and fonts already go together. If the list is empty or has nothing for that kind of site, go on here.

## Agents and runs

All read the run store (`some-uiux-agent-run-views` skill).

- Live team graph: `agent-graph`. Timeline per agent: `agent-lanes`. Planned steps checked off: `agent-plan`. Call timing: `trace-waterfall`. One agent's status card: `agent-monitor`. Hand-offs between agents: `agent-handoff`. Fleet overview: `agent-fleet`. Inline loader with one glyph per phase: `agent-loader`. A capsule for work in the background: `live-activity`.
- More: `agent-board`, `agent-tree`, `run-trace`, `run-overview`, `subagent-list`, `agent-checkpoints`, `activity-stack`, `agent-activities`, `flow-graph`, `notch-island`.

## Review and approvals

- Human decision on an action: `approval-prompt`. One tool call in detail: `tool-call-card`. Raw payloads: `json-inspector`.
- More: `agent-inbox`, `run-review-queue`, `decision-stack`, `inline-diff`, `reviewable-diff`, `autonomy-dial`, `permission-grant`, `computer-use-viewer`, `agent-terminal`.

## Chat

- Scrolling: `message-scroller`. Answer text: `markdown-stream`. Input: `chat-composer`. Reasoning: `thinking-state`, `thinking-indicator`. Under an answer: `message-actions`, `reaction-bar`. Receipts and typing: `chat-indicators`. Context usage: `context-window`. Inline completion: `ghost-text`. Answer card: `ai-answer`. Conversation list: `conversation-list`. Reply quote: `reply-preview`.
- More: `chat-thread`, `message-branches`, `message-edit`, `message-queue`, `regenerate-menu`, `model-picker`, `reasoning-effort`, `citations`, `grounded-answer`, `artifact-canvas`, `gen-ui-frame`, `prompt-editor`.

## Voice

- Call and recording overlay: `call-overlay`. Audio bars: `waveform`.
- More: `voice-session`, `voice-button`, `live-waveform`, `bar-visualizer`, `aura-orb`, `mic-selector`, `transcript-viewer`, `dtmf-keypad`.

## Evals, analytics and data

- Eval score per run: `eval-score`. Charts: `chart`. Tables: `data-table`. Heatmap: `heatmap`. Trend card: `area-trend-card`. Progress rings: `goal-rings`. Gauge: `gauge`. Uptime: `uptime-bar`. Activity calendar: `activity-terrain`.
- More: `eval-suite`, `experiment-compare`, `model-leaderboard`, `confusion-matrix`, `latency-cdf`, `annotation-queue`, `dataset-manager`, `data-grid`, `sankey-chart`, `funnel-flow`, `cohort-retention`, `map-view`, `agent-globe`.

## Operations, gateway and coding agents

- API keys: `api-keys`. Status in a bar: `status-item`, `status-dot`.
- More: `mcp-servers`, `mcp-add-server`, `automations`, `workflow-builder`, `audit-log`, `webhooks`, `usage-meter`, `spend-limits`, `model-router`, `provider-keys`, `rate-limit-rules`, `llm-alerts`, `queue-monitor`, `test-results`, `stack-trace`, `commit-card`, `pull-request-bar`, `code-runner`, `todo-list`, `web-preview`.

## App screens

- Shell and layout: `app-shell`, `sidebar`, `settings-layout`, `site-header`, `site-footer`, `error-pages`, `access-denied`.
- Auth: `auth-card`, `auth-split`, `auth-page`, `forgot-password`, `reset-password`, `verify-email`, `two-factor-setup`, `passkeys`, `device-login`, `oauth-consent`, `sessions-devices`.
- Settings: `settings-profile`, `settings-team`, `settings-security`, `settings-notifications`, `settings-billing`, `settings-api-keys`, `invite-members`, `delete-account`, `notification-center`.
- Onboarding: `onboarding-checklist`, `setup-wizard`, `tour`, `cookie-consent`.
- CRM and workspace: `deal-pipeline`, `record-header`, `record-timeline`, `activity-feed`, `day-agenda`, `booking-card`, `transactions-list`, `category-budget`, `subscriptions`.
- More: `checkout`, `credits-wallet`, `upgrade-gate`, `cancel-flow`, `roles-permissions`, `kanban-board`, `gantt-timeline`, `media-library`, plus app templates such as `template-crm` and `template-mail`.

## Marketing and content

- Page parts: `hero`, `logo-cloud`, `feature-grid`, `feature-trio`, `bento-section`, `how-it-works`, `stats-band`, `testimonials`, `faq-section`, `cta-section`, `newsletter`, `waitlist`, `contact-section`, `trust-section`, `integrations-section`, `sdk-quickstart`, `compare-page`, `team-grid`, `careers`, `case-studies`, `announcement-bar`, `announcement-pill`, footers (`footer-columns`, `footer-minimal`, `footer-status`, `footer-wordmark`).
- Whole pages: `template-saas-landing`, `template-waitlist-landing`, `template-docs-site`, `template-app-dashboard`.
- Content: `blog-grid`, `blog-post`, `changelog-feed`, `legal-page`, `search-results`, `catalog-grid`.
- More: `pricing-plans`, `pricing-card`, `hero-split`, `hero-product`, `feature-split`, `help-center` (see the `some-uiux-landing-pages` skill).

## Backgrounds, effects and text

- Backgrounds: `mesh-gradient`, `grain-gradient`, `caustics-background`, `shader-canvas`, `flickering-grid`, `dot-spotlight`, `aurora`, `light-rays`, `node-field`, `grid-pattern`, `topo-background` (see `some-uiux-shader-backgrounds`).
- Effects: `border-trail`, `shine-border`, `glow-effect`, `magic-card`, `spotlight`, `marquee`, `progressive-blur`, `scroll-progress`, `confetti`, `liquid-metal`, `glass-surface`.
- Text animation: `text-animate`, `typewriter`, `word-rotate`, `number-ticker`, `shimmer-text`, `gradient-text`, `decode-text`, `split-flap-text`, `morphing-text`, `token-stream`.

## Core components

`button`, `action-button`, `split-button`, `hold-button`, `segmented-control`, `toggle-group`, `theme-toggle`, `input`, `textarea`, `select`, `combobox`, `autocomplete`, `checkbox`, `radio-group`, `switch`, `slider`, `number-field`, `otp-input`, `password-field`, `date-picker`, `date-range-picker`, `time-picker`, `file-drop`, `tags-input`, `mention-input`, `color-picker`, `dialog`, `sheet`, `drawer`, `popover`, `tooltip`, `menu`, `dropdown`, `context-menu`, `command-menu`, `toast`, `tabs`, `breadcrumb`, `pagination`, `stepper`, `accordion`, `card`, `badge`, `tag`, `avatar`, `alert`, `progress`, `skeleton`, `spinner`, `empty`, `code-block`, `kbd`, `tree-view`, `file-tree`, `carousel`, `video-player`, `lightbox`.

## Pitfalls

- An item name is not always its import name: read the item's page for the import line (`HeroCentered` from `hero`, `CTASection` from `cta-section`).
- Do not install an item's dependencies by hand; the CLI resolves them.
- If two items look similar (`agent-plan` vs `agent-monitor`, `chart` vs `area-trend-card`), read both pages' "when to use" before choosing.
