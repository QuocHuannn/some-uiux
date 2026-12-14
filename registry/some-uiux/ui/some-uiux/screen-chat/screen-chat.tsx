"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { AiAnswer } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { Button } from "@/components/ui/some-uiux/button";
import { ChatComposer, type AttachKind, type ComposerMessage } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { CommandMenu, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";
import { ConversationList, filterConversations, groupConversations, nextAfterDelete } from "@/components/ui/some-uiux/blocks/chat/conversation-list";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { NoRuns } from "@/components/ui/some-uiux/illustrations/empty-states";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { cn } from "@/lib/some-uiux/utils";
import { ChatModelPicker } from "./chat-model-picker";
import {
  composerOwnsModel,
  latestThinking,
  layoutFor,
  normalizeSuggestion,
  type ChatAssistantMessage,
  type ChatConversationItem,
  type ChatMessage,
  type ChatPermission,
  type ChatSuggestion,
  type ModelOption,
  type PermissionDecision,
  type PermissionScope,
} from "./screen-chat-utils";

export * from "./screen-chat-utils";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const I = {
  menu: (
    <svg {...svg} strokeWidth="1.5">
      <path d="M3 4.5h10M3 8h6.5M3 11.5h10" />
    </svg>
  ),
  panel: (
    <svg {...svg} strokeWidth="1.4">
      <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="2.5" />
      <path d="M9.5 2.75v10.5" />
    </svg>
  ),
  sidebar: (
    <svg {...svg} strokeWidth="1.4">
      <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="2.5" />
      <path d="M6.5 2.75v10.5" />
    </svg>
  ),
  compose: (
    <svg {...svg} strokeWidth="1.4">
      <path d="M7 3.5H4.8A1.8 1.8 0 0 0 3 5.3v5.9A1.8 1.8 0 0 0 4.8 13h5.9a1.8 1.8 0 0 0 1.8-1.8V9M10.9 2.9a1.1 1.1 0 0 1 1.6 1.6L8 9l-2.3.6L6.3 7.3z" />
    </svg>
  ),
  search: (
    <svg {...svg} strokeWidth="1.5">
      <circle cx="7" cy="7" r="4.2" />
      <path d="M10.2 10.2L13 13" />
    </svg>
  ),
  shield: (
    <svg {...svg} strokeWidth="1.4">
      <path d="M8 2.2l4.6 1.6v3.7c0 2.7-1.9 4.6-4.6 5.5-2.7-.9-4.6-2.8-4.6-5.5V3.8z" />
      <path d="M6.2 8l1.3 1.3 2.4-2.6" />
    </svg>
  ),
  check: (
    <svg {...svg} strokeWidth="1.7">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
};

const WIDTH_FALLBACK = 1000;

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [w, setW] = useState(WIDTH_FALLBACK);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => e && setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

function IconButton({ label, pressed, onClick, children, className }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "grid size-7 flex-none place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-muted hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted aria-pressed:text-foreground [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Enter allows, Esc denies. Once decided it folds into a receipt. */
function PermissionCard({ permission, onDecide }: { permission: ChatPermission; onDecide: (decision: PermissionDecision, scope: PermissionScope) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scope, setScope] = useState<PermissionScope>("once");
  const pending = !permission.decision;
  useEffect(() => {
    if (pending) ref.current?.focus({ preventScroll: true });
  }, [pending]);

  if (permission.decision) {
    const allowed = permission.decision === "allow";
    return (
      <div className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <span className={cn("size-3.5", allowed ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>{allowed ? I.check : <span className="grid size-3.5 place-items-center">×</span>}</span>
        <span>
          {allowed ? "Allowed" : "Denied"}
          {permission.tool ? ` ${permission.tool}` : ""}
          {allowed ? (permission.scope === "chat" ? " for this chat" : " once") : ""}
        </span>
      </div>
    );
  }

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLElement && e.target.closest("button, [role=radio]") && e.key === "Enter") return;
    if (e.key === "Enter") {
      e.preventDefault();
      onDecide("allow", scope);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onDecide("deny", scope);
    }
  };

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={-1}
      aria-label="Permission request"
      onKeyDown={key}
      className="mt-3 rounded-xl border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] outline-none focus-visible:border-foreground/30"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 size-4 flex-none text-muted-foreground">{I.shield}</span>
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-medium text-foreground">{permission.title}</div>
          {permission.description && <div className="mt-0.5 text-[12.5px] leading-5 text-muted-foreground">{permission.description}</div>}
          {permission.detail && <code className="mt-2 block overflow-x-auto rounded-lg bg-muted px-2.5 py-1.5 font-mono text-[12px] whitespace-pre text-foreground/85">{permission.detail}</code>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          aria-label="Remember for"
          size="sm"
          value={scope}
          onValueChange={(v) => setScope(v as PermissionScope)}
          options={[
            { value: "once", label: "Just once" },
            { value: "chat", label: "This chat" },
          ]}
        />
        <div className="flex gap-1.5">
          <Button variant="ghost" size="sm" iconRight={<Kbd size="sm">Esc</Kbd>} onClick={() => onDecide("deny", scope)}>
            Deny
          </Button>
          <Button size="sm" iconRight={<Kbd size="sm" tone="inverse">⏎</Kbd>} onClick={() => onDecide("allow", scope)}>
            Allow
          </Button>
        </div>
      </div>
    </div>
  );
}

const sparkAvatar = (
  <span aria-hidden className="grid size-7 flex-none place-items-center rounded-full border bg-card text-foreground [&_svg]:size-3.5">
    <SparkGlyph />
  </span>
);

export interface ScreenChatProps {
  conversations: ChatConversationItem[];
  /** The open conversation. An unknown or null id shows a new chat. */
  activeId?: string | null;
  onSelectConversation?: (id: string) => void;
  onNewChat?: () => void;
  onHome?: () => void;
  onRenameConversation?: (id: string, title: string) => void;
  onDeleteConversation?: (id: string) => void;

  messages: ChatMessage[];
  /** A run is in flight: send becomes Stop. */
  busy?: boolean;
  onSend?: (message: ComposerMessage) => void;
  onStop?: () => void;
  onAttach?: (kind: AttachKind) => void;
  onPermission?: (messageId: string, decision: PermissionDecision, scope: PermissionScope) => void;
  onRegenerate?: (messageId: string) => void;
  onFeedback?: (messageId: string, rating: "good" | "bad", reason?: string) => void;
  onCopy?: (messageId: string, text: string) => void;
  /** The face beside each assistant turn. */
  assistantAvatar?: (args: { message: ChatAssistantMessage; last: boolean; busy: boolean }) => ReactNode;

  models?: ModelOption[];
  model?: string;
  onModelChange?: (id: string) => void;

  suggestions?: ChatSuggestion[];
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;

  /** The right panel. false removes it. Default: the latest turn's thinking in full. */
  panel?: ReactNode | false;
  panelTitle?: string;
  defaultPanelOpen?: boolean;

  brand?: ReactNode;
  sidebarFooter?: ReactNode;
  /** Extra actions in the search menu. */
  commands?: CommandItem[];
  hotkey?: string | false;

  height?: number | string;
  defaultSidebarCollapsed?: boolean;
  className?: string;
}

export function ScreenChat({
  conversations,
  activeId = null,
  onSelectConversation,
  onNewChat,
  onHome,
  onRenameConversation,
  onDeleteConversation,
  messages,
  busy = false,
  onSend,
  onStop,
  onAttach,
  onPermission,
  onRegenerate,
  onFeedback,
  onCopy,
  assistantAvatar,
  models = [],
  model,
  onModelChange,
  suggestions = [],
  emptyTitle = "What can I help with?",
  emptyDescription,
  panel,
  panelTitle = "Run details",
  defaultPanelOpen = false,
  brand,
  sidebarFooter,
  commands = [],
  hotkey = "mod+k",
  height = 720,
  defaultSidebarCollapsed = false,
  className,
}: ScreenChatProps) {
  const root = useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  const layout = layoutFor(width);
  const [collapsed, setCollapsed] = useState(defaultSidebarCollapsed);
  const [panelOpen, setPanelOpen] = useState(defaultPanelOpen);
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [doomed, setDoomed] = useState<ChatConversationItem | null>(null);
  const [ownModel, setOwnModel] = useState(model ?? models.find((m) => m.default)?.id ?? models[0]?.id ?? "");
  const modelId = model ?? ownModel;
  const pickModel = (id: string) => {
    setOwnModel(id);
    onModelChange?.(id);
  };

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const fresh = messages.length === 0;
  // Only the order is used: pinned first, then newest first, which no clock changes, so a fixed one keeps render pure.
  const sorted = useMemo(() => groupConversations(conversations, 0).flatMap((g) => g.items), [conversations]);
  const details = panel === undefined ? latestThinking(messages) : undefined;
  const hasPanel = panel !== false;
  const sidebarVisible = layout !== "narrow" && !collapsed;
  const panelDocked = layout === "wide" && hasPanel && panelOpen;
  const panelSheet = layout !== "wide" && hasPanel && panelOpen;

  const select = useCallback(
    (id: string) => {
      onSelectConversation?.(id);
      setNavOpen(false);
    },
    [onSelectConversation],
  );
  const newChat = () => {
    onNewChat?.();
    setNavOpen(false);
  };

  // Keep the thread pinned to the bottom while an answer streams in, unless the reader scrolled up.
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  useEffect(() => {
    const el = scroller.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  });

  const commandItems: CommandItem[] = useMemo(
    () => [
      { id: "new-chat", label: "New chat", group: "Actions", icon: I.compose, shortcut: [] },
      ...commands,
      ...sorted.map((c): CommandItem => ({ id: `chat:${c.id}`, label: c.title, group: "Chats", icon: I.menu })),
    ],
    [commands, sorted],
  );
  const onCommand = (item: CommandItem) => {
    if (item.id === "new-chat") newChat();
    else if (item.id.startsWith("chat:")) select(item.id.slice(5));
  };

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        {onHome ? (
          <button type="button" onClick={onHome} className="min-w-0 flex-1 rounded-[8px] text-left outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
            {brand}
          </button>
        ) : (
          <div className="min-w-0 flex-1">{brand}</div>
        )}
        {layout !== "narrow" && (
          <IconButton label="Collapse sidebar" onClick={() => setCollapsed(true)}>
            {I.sidebar}
          </IconButton>
        )}
      </div>
      <div className="flex flex-col gap-1 px-2 pb-1">
        <Button variant="secondary" size="sm" icon={I.compose} className="w-full justify-start" onClick={newChat}>
          New chat
        </Button>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8 items-center gap-2 rounded-[8px] px-3 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3.5"
        >
          {I.search}
          <span className="flex-1 text-left">Search chats</span>
          {hotkey && (
            <span aria-hidden className="flex gap-0.5">
              <Kbd size="sm">⌘</Kbd>
              <Kbd size="sm">K</Kbd>
            </span>
          )}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pt-1">
        <ConversationList
          conversations={conversations}
          activeId={activeId}
          onSelect={select}
          search={false}
          onRename={onRenameConversation}
          onDelete={onDeleteConversation ? (c) => setDoomed(c) : undefined}
        />
      </div>
      {sidebarFooter && <div className="border-t px-3 py-2.5">{sidebarFooter}</div>}
    </div>
  );

  const rail = (
    <div className="flex h-full w-[52px] flex-col items-center gap-1 border-r py-3">
      <IconButton label="Expand sidebar" onClick={() => setCollapsed(false)}>
        {I.sidebar}
      </IconButton>
      <IconButton label="New chat" onClick={newChat}>
        {I.compose}
      </IconButton>
      <IconButton label="Search chats" onClick={() => setSearchOpen(true)}>
        {I.search}
      </IconButton>
    </div>
  );

  const lastId = messages[messages.length - 1]?.id;
  const thread = (
    <div className="mx-auto flex w-full max-w-[712px] flex-col gap-6 px-4 pt-6 pb-8">
      {messages.map((m) => {
        if (m.role === "user") {
          return (
            <div key={m.id} className="flex flex-col items-end gap-1.5">
              <p className="sr-only">You said:</p>
              <div className="max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-[14.5px] leading-6 text-foreground">{m.text}</div>
            </div>
          );
        }
        const last = m.id === lastId;
        const running = m.status === "thinking" || m.status === "streaming";
        return (
          <div key={m.id} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3">
            <p className="sr-only">Assistant:</p>
            <div className="pt-px">{assistantAvatar ? assistantAvatar({ message: m, last, busy: busy && last }) : sparkAvatar}</div>
            <div className="min-w-0">
              {m.thinking && <ThinkingState variant="compact" steps={m.thinking.steps} status={m.thinking.status} elapsed={m.thinking.elapsed} startedAt={m.thinking.startedAt} endedAt={m.thinking.endedAt} />}
              {m.permission && <PermissionCard permission={m.permission} onDecide={(d, s) => onPermission?.(m.id, d, s)} />}
              {(m.status !== "thinking" || m.text || m.sources?.length) && (
              <AiAnswer
                card={false}
                className={cn((m.thinking || m.permission) && "mt-3")}
                text={m.text}
                status={m.status}
                sources={m.sources}
                error={m.error}
                meta={m.meta}
                suggestions={last && !running ? m.suggestions : undefined}
                onSuggestion={(q) => onSend?.({ text: q, model: modelId, mode: "ask", attachments: [], apps: [], folder: null })}
                onRegenerate={last && onRegenerate ? () => onRegenerate(m.id) : undefined}
                onFeedback={onFeedback ? (rating, reason) => onFeedback(m.id, rating, reason) : undefined}
                onCopy={(t) => onCopy?.(m.id, t)}
              />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const empty = (
    <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col items-center justify-center px-4 py-8 text-center">
      <NoRuns title={emptyTitle} description={emptyDescription ?? "Ask a question, or start from one of these."} compact />
      {suggestions.length > 0 && (
        <div className="mt-5 grid w-full gap-2 text-left sm:grid-cols-2">
          {suggestions.map((s) => {
            const t = normalizeSuggestion(s);
            return (
              <button
                key={t.title}
                type="button"
                onClick={() => onSend?.({ text: t.prompt, model: modelId, mode: "ask", attachments: [], apps: [], folder: null })}
                className="flex items-start gap-2.5 rounded-xl border bg-card px-3.5 py-3 outline-none transition-colors hover:bg-muted/50 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t.icon && <span className="mt-0.5 size-4 flex-none text-muted-foreground [&>svg]:size-full">{t.icon}</span>}
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-medium text-foreground">{t.title}</span>
                  {t.description && <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted-foreground">{t.description}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const panelBody = panel ?? (
    <div className="p-3">
      {details?.thinking ? (
        <ThinkingState
          steps={details.thinking.steps}
          status={details.thinking.status}
          elapsed={details.thinking.elapsed}
          startedAt={details.thinking.startedAt}
          endedAt={details.thinking.endedAt}
          reasoning={details.thinking.reasoning}
          open
          collapseOnDone={false}
        />
      ) : (
        <p className="px-1 py-6 text-center text-[13px] text-muted-foreground">Details of the latest turn show up here.</p>
      )}
    </div>
  );

  return (
    <div
      ref={root}
      className={cn("relative flex w-full min-w-0 overflow-hidden rounded-2xl border bg-background text-foreground", className)}
      style={{ height } as CSSProperties}
    >
      {sidebarVisible ? <aside aria-label="Conversations" className="w-[264px] flex-none border-r bg-background">{sidebar}</aside> : layout !== "narrow" ? rail : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] flex-none items-center gap-2 border-b px-3">
          {layout === "narrow" && (
            <IconButton label="Conversations" onClick={() => setNavOpen(true)}>
              {I.menu}
            </IconButton>
          )}
          <h2 className="min-w-0 flex-1 truncate text-[14px] font-medium">{active?.title ?? "New chat"}</h2>
          {models.length > 0 && !composerOwnsModel(width) && <ChatModelPicker models={models} model={modelId} onModelChange={pickModel} />}
          {hasPanel && (
            <IconButton label={panelTitle} pressed={panelOpen} onClick={() => setPanelOpen((o) => !o)}>
              {I.panel}
            </IconButton>
          )}
        </header>

        <div
          ref={scroller}
          className="min-h-0 flex-1 overflow-y-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
          }}
        >
          {fresh ? empty : thread}
        </div>

        <div className="flex-none px-4 pb-4">
          <div className="mx-auto w-full max-w-[640px]">
            <ChatComposer
              busy={busy}
              onStop={onStop}
              onSubmit={(m) => {
                pinned.current = true;
                onSend?.(m);
              }}
              onAttach={onAttach}
              apps={[]}
              folders={[]}
              models={composerOwnsModel(width) ? models : []}
              model={modelId}
              onModelChange={pickModel}
            />
          </div>
        </div>
      </div>

      {panelDocked && (
        <aside aria-label={panelTitle} className="flex w-[340px] flex-none flex-col border-l">
          <div className="flex h-[52px] flex-none items-center justify-between border-b pr-2 pl-4">
            <h2 className="text-[13.5px] font-medium">{panelTitle}</h2>
            <Button variant="ghost" size="xs" onClick={() => setPanelOpen(false)}>
              Close
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{panelBody}</div>
        </aside>
      )}

      <Sheet open={panelSheet} onOpenChange={setPanelOpen} side="right" title={panelTitle}>
        {panelBody}
      </Sheet>
      <Sheet open={navOpen && layout === "narrow"} onOpenChange={setNavOpen} side="left" title="Conversations" bare>
        <div className="h-full min-h-[420px]">{sidebar}</div>
      </Sheet>

      <CommandMenu
        items={commandItems}
        open={searchOpen}
        onOpenChange={setSearchOpen}
        hotkey={hotkey}
        placeholder="Search chats"
        onSelect={onCommand}
        search={(items, q) => {
          const text = q.trim();
          if (!text) return items;
          const chatIds = new Set(filterConversations(conversations, text).map((c) => `chat:${c.id}`));
          return items.filter((i) => (i.id.startsWith("chat:") ? chatIds.has(i.id) : i.label.toLowerCase().includes(text.toLowerCase())));
        }}
        aria-label="Search chats"
      />

      <Dialog
        open={!!doomed}
        onOpenChange={(o) => !o && setDoomed(null)}
        title="Delete this chat?"
        description={doomed ? `“${doomed.title}” will be removed from your list.` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDoomed(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (doomed) {
                  if (doomed.id === activeId) {
                    const next = nextAfterDelete(sorted, doomed.id);
                    if (next) onSelectConversation?.(next);
                    else onNewChat?.();
                  }
                  onDeleteConversation?.(doomed.id);
                }
                setDoomed(null);
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}

export default ScreenChat;
