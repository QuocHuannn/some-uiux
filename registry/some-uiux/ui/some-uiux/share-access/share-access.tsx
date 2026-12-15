"use client";
/** @registry name="share-access" type="ui" title="Share Access" description="A panel that decides who may open one file or project: typed addresses become checked chips with directory suggestions, everyone's permission sits in a small menu, removals can be taken back, and the public link has its own switch, permission and copy button, all animated where they happen." */

/**
 * ShareAccess: who can open one thing and what they may do. The field turns names and addresses into chips (Enter,
 * comma, semicolon, Tab, a pasted list); people from the directory resolve with their photo, an address that is not
 * valid (or already has access) turns red with a reason under the field. Suggestions are a combobox listbox. Choose a
 * permission for the batch and press Invite: each newcomer appears at the end of the list, tinted for a moment and
 * marked Pending. Each person's role changes from a menu (radio items) that also removes access; a removal folds the
 * row away and an inline bar offers Undo,
 * which puts the person back where they were. A second menu flips the file between invite-only and open to the link,
 * the latter with its own permission; the copy button swaps its label in a fixed-width box. A polite live region
 * narrates each change. With reduced motion, rows, chips, labels and icons change at once.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type Ref, type RefObject } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, Odometer, RowShell, SwapText, prefersReducedMotion, useChangeCount, useMotionList } from "@/lib/some-uiux/motion";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Menu, type MenuItem, type MenuSection } from "../menu";
import { Spinner } from "../spinner";
import { setRefs } from "../use-floating";

export type ShareRole = "owner" | "editor" | "commenter" | "viewer";
export type ShareGeneralAccess = "restricted" | "link";

export interface ShareAccessContact {
  email: string;
  name?: string;
  /** Photo URL. */
  src?: string;
}

export interface ShareAccessMember extends ShareAccessContact {
  id: string;
  role: ShareRole;
  /** Invited, not yet accepted. */
  pending?: boolean;
}

export interface ShareAccessProps {
  /** Name of the shared object; it appears in the panel heading and in the field's label. Default "this file". */
  title?: string;
  /** Who is on it now. Pair with onMembersChange to own the list. */
  members?: readonly ShareAccessMember[];
  defaultMembers?: readonly ShareAccessMember[];
  /** Receives the complete updated array each time someone is invited, re-roled, removed or restored. */
  onMembersChange?: (members: ShareAccessMember[]) => void;
  access?: ShareGeneralAccess;
  defaultAccess?: ShareGeneralAccess;
  onAccessChange?: (access: ShareGeneralAccess) => void;
  /** What anyone with the link may do. */
  linkRole?: Exclude<ShareRole, "owner">;
  defaultLinkRole?: Exclude<ShareRole, "owner">;
  onLinkRoleChange?: (role: Exclude<ShareRole, "owner">) => void;
  /** Contacts offered as you type; anyone already on the list or already chipped is skipped. */
  directory?: readonly ShareAccessContact[];
  /** What Copy link puts on the clipboard. Without it there is no Copy link. */
  link?: string;
  /** The member using the app, marked (you); they cannot remove themselves here. */
  selfId?: string;
  /** Role preselected for new invites. Default "editor". */
  defaultInviteRole?: Exclude<ShareRole, "owner">;
  /** The valid chips and the role. Return a promise to show Sending; a rejection keeps the chips and shows its message. */
  onInvite?: (people: ShareAccessContact[], role: Exclude<ShareRole, "owner">) => void | Promise<unknown>;
  onCopyLink?: (link: string) => void;
  /** Shows a Done button, e.g. to close the popover the panel sits in. */
  onDone?: () => void;
  /** Rows shown before the list scrolls. Default 5. */
  visibleRows?: number;
  className?: string;
}

type GrantRole = Exclude<ShareRole, "owner">;

const ROLES: { value: GrantRole; label: string; verb: string; description: string }[] = [
  { value: "editor", label: "Editor", verb: "can edit", description: "Change anything and share it" },
  { value: "commenter", label: "Commenter", verb: "can comment", description: "Read, suggest and comment" },
  { value: "viewer", label: "Viewer", verb: "can view", description: "Read only" },
];
const roleLabel = (r: ShareRole) => (r === "owner" ? "Owner" : (ROLES.find((x) => x.value === r)?.label ?? r));
/** "can edit" for a sentence, e.g. "Anyone holding the link can edit". */
const roleVerb = (r: ShareRole) => (r === "owner" ? "owns it" : (ROLES.find((x) => x.value === r)?.verb ?? r));

const EMAIL = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;
/** Danger text on a destructive tint: the token pulled toward the foreground, darker in light and lighter in dark, so it stays AA. */
const DANGER_INK = "text-[color-mix(in_oklch,var(--destructive)_72%,var(--foreground))]";
/**
 * Splits typed or pasted text into tokens: separators are commas, semicolons and new lines, and spaces only between
 * addresses ("a@b.co c@d.co"). "Name <a@b.co>" and a plain name ("Noor Haddad") stay one token.
 */
export function splitAddresses(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[,;\n]+/)) {
    const named = part.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
    if (named) {
      out.push(named[0]!.trim());
      continue;
    }
    const words = part.trim().split(/\s+/).filter(Boolean);
    if (words.length > 1 && words.every((w) => w.includes("@"))) out.push(...words);
    else if (words.length) out.push(words.join(" "));
  }
  return out;
}

interface Chip {
  key: string;
  text: string;
  contact?: ShareAccessContact;
  /** Why it cannot be invited. */
  problem?: string;
}

const PERSON_ROW_PX = 52;

/* ── Glyphs ── */
const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const Chevron = () => (
  <svg {...svg} className="size-3.5 flex-none transition-[rotate] duration-(--su-dur-fast) in-aria-expanded:rotate-180 motion-reduce:transition-none">
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);
const Lock = () => (
  <svg {...svg} className="size-4">
    <rect x="3.25" y="7" width="9.5" height="6.5" rx="1.5" />
    <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);
const Globe = () => (
  <svg {...svg} className="size-4">
    <circle cx="8" cy="8" r="5.75" />
    <path d="M2.5 8h11M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25Z" />
  </svg>
);
const LinkGlyph = () => (
  <svg {...svg} className="size-4">
    <path d="M6.75 9.25a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.6.6M9.25 6.75a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.6-.6" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...svg} className={cn("size-4", STATE_TEXT.finished)}>
    <path d="M3.5 8.5 6.5 11.5 12.5 4.75" />
  </svg>
);
const AlertGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5 flex-none", className)}>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);
const XGlyph = () => (
  <svg {...svg} className="size-3">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/** Controlled when `value` is given, else its own state. */
function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [own, setOwn] = useState(initial);
  const current = value === undefined ? own : value;
  const set = useCallback(
    (v: T) => {
      if (value === undefined) setOwn(v);
      onChange?.(v);
    },
    [value, onChange],
  );
  return [current, set];
}

/** A trigger whose width glides to its new label instead of jumping (reduced motion: at once). */
function useWidthGlide(ref: RefObject<HTMLElement | null>, key: unknown) {
  const last = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const to = el.offsetWidth;
    const from = last.current;
    last.current = to;
    if (from === null || from === to || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [ref, key]);
}

/** The compact role button a Menu clones (it passes onClick, aria-expanded and its ref through `rest`). */
function RoleTrigger({ label, name, buttonRef, ...rest }: { label: string; name: string; buttonRef?: (node: HTMLButtonElement | null) => void } & Record<string, unknown>) {
  const ref = useRef<HTMLButtonElement>(null);
  useWidthGlide(ref, label);
  return (
    <button
      {...rest}
      ref={(node) => setRefs(node, ref, buttonRef, rest.ref as Ref<HTMLButtonElement> | undefined)}
      type="button"
      aria-label={`${name}: ${label}`}
      className={cn(
        "inline-flex h-7 flex-none items-center justify-end gap-1 overflow-hidden rounded-[8px] pr-1.5 pl-2 text-[12.5px] whitespace-nowrap text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground pointer-coarse:h-9",
        focusRing,
      )}
    >
      <SwapText value={label}>{label}</SwapText>
      <Chevron />
    </button>
  );
}

export function ShareAccess({
  title = "this file",
  members: membersProp,
  defaultMembers = [],
  onMembersChange,
  access: accessProp,
  defaultAccess = "restricted",
  onAccessChange,
  linkRole: linkRoleProp,
  defaultLinkRole = "viewer",
  onLinkRoleChange,
  directory = [],
  link,
  selfId,
  defaultInviteRole = "editor",
  onInvite,
  onCopyLink,
  onDone,
  visibleRows = 5,
  className,
}: ShareAccessProps) {
  const uid = useId();
  const headingId = `${uid}-heading`;
  const listboxId = `${uid}-suggestions`;
  const problemId = `${uid}-problem`;
  const fieldId = `${uid}-field`;

  const [members, setMembersRaw] = useControllable<readonly ShareAccessMember[]>(membersProp, defaultMembers, onMembersChange as ((m: readonly ShareAccessMember[]) => void) | undefined);
  const setMembers = (next: ShareAccessMember[]) => setMembersRaw(next);
  const [access, setAccess] = useControllable<ShareGeneralAccess>(accessProp, defaultAccess, onAccessChange);
  const [linkRole, setLinkRole] = useControllable<GrantRole>(linkRoleProp, defaultLinkRole, onLinkRoleChange);

  const [text, setText] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);
  const [marked, setMarked] = useState(false);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [inviteRole, setInviteRole] = useState<GrantRole>(defaultInviteRole);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [fresh, setFresh] = useState<string[]>([]);
  const [undo, setUndo] = useState<{ member: ShareAccessMember; index: number; n: number } | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");
  const say = (msg: string) => setAnnouncement((prev) => (prev === msg ? `${msg}\u00a0` : msg));

  const field = useRef<HTMLInputElement>(null);
  const undoBtn = useRef<HTMLButtonElement>(null);
  const rowTriggers = useRef(new Map<string, HTMLButtonElement>());
  const focusAfter = useRef<string | null>(null);

  /* ── Directory and chips ── */

  const known = useMemo(() => new Set(members.map((m) => m.email.toLowerCase())), [members]);
  const chipped = useMemo(() => new Set(chips.map((c) => (c.contact?.email ?? c.text).toLowerCase())), [chips]);

  const query = text.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!query) return [];
    return directory
      .filter((p) => !known.has(p.email.toLowerCase()) && !chipped.has(p.email.toLowerCase()))
      .filter((p) => p.email.toLowerCase().startsWith(query) || (p.name ?? "").toLowerCase().split(/\s+/).some((part) => part.startsWith(query)) || (p.name ?? "").toLowerCase().startsWith(query))
      .slice(0, 6);
  }, [directory, query, known, chipped]);
  const open = focused && suggestions.length > 0;
  const activeIndex = Math.min(active, Math.max(0, suggestions.length - 1));

  const toChip = useCallback(
    (raw: string, contact?: ShareAccessContact): Chip | null => {
      const t = raw.trim();
      if (!t) return null;
      let person = contact;
      if (!person) {
        const named = t.match(/^(.*?)\s*<([^>]+)>$/);
        const email = (named ? named[2]! : t).trim();
        const lower = email.toLowerCase();
        person = directory.find((p) => p.email.toLowerCase() === lower || (p.name ?? "").toLowerCase() === t.toLowerCase());
        if (!person && EMAIL.test(email)) person = { email, name: named?.[1]?.replace(/^"|"$/g, "") || undefined };
        if (!person) return { key: `bad:${t}`, text: t, problem: `“${t}” isn’t a valid email address` };
      }
      const email = person.email.toLowerCase();
      if (known.has(email)) return { key: `has:${email}`, text: person.name ?? person.email, contact: person, problem: `${person.name ?? person.email} already has access` };
      return { key: email, text: person.name ?? person.email, contact: person };
    },
    [directory, known],
  );

  const addChips = (raws: { raw: string; contact?: ShareAccessContact }[]) => {
    const added: Chip[] = [];
    const seen = new Set(chips.map((c) => c.key));
    let dupes = 0;
    for (const { raw, contact } of raws) {
      const chip = toChip(raw, contact);
      if (!chip) continue;
      if (seen.has(chip.key)) {
        dupes++;
        continue;
      }
      seen.add(chip.key);
      added.push(chip);
    }
    if (added.length) {
      setChips((c) => [...c, ...added]);
      setSendError("");
      const bad = added.filter((c) => c.problem);
      const good = added.length - bad.length;
      say([good ? `Added ${good === 1 ? added.find((c) => !c.problem)!.text : `${good} people`}` : "", bad.length ? bad.map((b) => b.problem).join(". ") : "", dupes ? "Already added" : ""].filter(Boolean).join(". "));
    } else if (dupes) say("Already added");
    setText("");
    setMarked(false);
    setActive(0);
  };

  const removeChip = (key: string, refocus = true) => {
    const chip = chips.find((c) => c.key === key);
    setChips((c) => c.filter((x) => x.key !== key));
    setMarked(false);
    if (chip) say(`Removed ${chip.text}`);
    if (refocus) field.current?.focus();
  };

  const editChip = (chip: Chip) => {
    setChips((c) => c.filter((x) => x.key !== chip.key));
    setText(chip.text);
    setMarked(false);
    field.current?.focus();
  };

  const pick = (p: ShareAccessContact) => {
    addChips([{ raw: p.email, contact: p }]);
    field.current?.focus();
  };

  /* ── Invite ── */

  const invalid = chips.filter((c) => c.problem);
  const valid = chips.filter((c) => !c.problem);

  const invite = async () => {
    if (sending || chips.length === 0) return;
    if (invalid.length) {
      say(`Fix or remove ${invalid.length === 1 ? "the entry" : `the ${invalid.length} entries`} marked in red first`);
      field.current?.focus();
      return;
    }
    const people = valid.map((c) => c.contact!);
    const role = inviteRole;
    try {
      const result = onInvite?.(people, role);
      if (result && typeof (result as Promise<unknown>).then === "function") {
        setSending(true);
        setSendError("");
        say("Sending invites");
        await result;
      }
    } catch (err) {
      setSending(false);
      const msg = err instanceof Error && err.message ? err.message : "Check your connection and try again.";
      setSendError(`Couldn’t send the invites. ${msg}`);
      say(`Couldn’t send the invites. ${msg}`);
      return;
    }
    setSending(false);
    const added: ShareAccessMember[] = people.map((p) => ({ id: `invite:${p.email.toLowerCase()}`, email: p.email, name: p.name, src: p.src, role, pending: true }));
    setMembers([...members, ...added]);
    setFresh(added.map((a) => a.id));
    setChips([]);
    setSendError("");
    const roleWord = roleLabel(role).toLowerCase();
    say(`Invited ${added.length === 1 ? (added[0]!.name ?? added[0]!.email) : `${added.length} people`} as ${roleWord}${added.length === 1 ? "" : "s"}`);
    field.current?.focus();
  };

  // A fresh row's tint plays once.
  useEffect(() => {
    if (!fresh.length) return;
    const t = window.setTimeout(() => setFresh([]), 1200);
    return () => window.clearTimeout(t);
  }, [fresh]);

  /* ── Members ── */

  const changeRole = (m: ShareAccessMember, role: GrantRole) => {
    if (m.role === role) return;
    setMembers(members.map((x) => (x.id === m.id ? { ...x, role } : x)));
    say(`${m.name ?? m.email} ${roleVerb(role)} now`);
  };

  const remove = (m: ShareAccessMember) => {
    const index = members.findIndex((x) => x.id === m.id);
    setMembers(members.filter((x) => x.id !== m.id));
    setUndo((u) => ({ member: m, index, n: (u?.n ?? 0) + 1 }));
    say(`Removed ${m.name ?? m.email}. Undo is available.`);
    focusAfter.current = "undo";
  };

  const restore = () => {
    if (!undo) return;
    const next = [...members];
    next.splice(Math.min(undo.index, next.length), 0, undo.member);
    setMembers(next);
    setFresh([undo.member.id]);
    say(`Restored ${undo.member.name ?? undo.member.email}`);
    focusAfter.current = undo.member.id;
    setUndo(null);
  };

  // Focus follows a removal to Undo, and an undo back to the restored person's role.
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    const t = window.setTimeout(() => {
      focusAfter.current = null;
      if (target === "undo") undoBtn.current?.focus({ preventScroll: true });
      else (rowTriggers.current.get(target) ?? field.current)?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(t);
  });

  // The undo bar leaves after a while, held while the pointer or focus is on it.
  const [holdUndo, setHoldUndo] = useState(false);
  useEffect(() => {
    if (!undo || holdUndo) return;
    const t = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(t);
  }, [undo, holdUndo]);

  const rows = useMotionList([...members], (m) => m.id, 240);

  // Whether people remain below the visible part of the list (drives the bottom fade).
  const listRef = useRef<HTMLUListElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const checkMore = useCallback(() => {
    const el = listRef.current;
    setMoreBelow(!!el && el.scrollHeight - el.scrollTop - el.clientHeight > 2);
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(checkMore);
    return () => cancelAnimationFrame(id);
  }, [checkMore, members.length, visibleRows]);

  /* ── Copy link ── */

  useEffect(() => {
    if (copy === "idle") return;
    const t = window.setTimeout(() => setCopy("idle"), 1800);
    return () => window.clearTimeout(t);
  }, [copy]);

  const copyLink = async () => {
    if (!link) return;
    try {
      await writeClipboard(link);
      setCopy("copied");
      say("Link copied");
      onCopyLink?.(link);
    } catch {
      setCopy("failed");
      say("Couldn’t copy the link");
    }
  };

  /* ── Field keys ── */

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      if (!suggestions.length) return;
      e.preventDefault();
      const d = k === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + d + suggestions.length) % suggestions.length);
      return;
    }
    if (k === "Enter") {
      e.preventDefault();
      const s = open ? suggestions[activeIndex] : undefined;
      if (s) pick(s);
      else if (text.trim()) addChips(splitAddresses(text).map((raw) => ({ raw })));
      else if (chips.length) void invite();
      return;
    }
    if ((k === "," || k === ";" || (k === "Tab" && !e.shiftKey) || (k === " " && text.includes("@"))) && text.trim()) {
      e.preventDefault();
      addChips(splitAddresses(text).map((raw) => ({ raw })));
      return;
    }
    if (k === "Escape") {
      if (text || open) {
        e.preventDefault();
        e.stopPropagation();
        setText("");
        setActive(0);
      }
      return;
    }
    if (k === "Backspace" && !text && chips.length) {
      e.preventDefault();
      const last = chips[chips.length - 1]!;
      if (!marked) {
        setMarked(true);
        say(`${last.text} selected. Press Backspace again to remove it.`);
      } else if (last.problem && !last.contact) editChip(last);
      else removeChip(last.key);
      return;
    }
    if (marked) setMarked(false);
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!/[,;\n]|\s\S/.test(pasted.trim())) return;
    e.preventDefault();
    addChips(splitAddresses(text + pasted).map((raw) => ({ raw })));
  };

  /* ── Menus ── */

  const roleItems = (current: ShareRole, removable: boolean): MenuSection[] => [
    { id: "roles", items: ROLES.map((r): MenuItem => ({ id: r.value, label: r.label, description: r.description, kind: "radio", checked: current === r.value })) },
    ...(removable ? [{ id: "danger", items: [{ id: "remove", label: "Remove access", danger: true }] }] : []),
  ];
  const accessItems: MenuItem[] = [
    { id: "restricted", label: "Invite only", description: "Just the people listed here", kind: "radio", checked: access === "restricted" },
    { id: "link", label: "Anyone holding the link", description: "No sign-in needed to open", kind: "radio", checked: access === "link" },
  ];

  const accessTurn = useChangeCount(access);
  const linkLine = access === "link" ? `Anyone holding the link ${roleVerb(linkRole)}` : "Only the people listed above can open it";
  // Half a row more than asked shows the next person cut by the edge, so the list reads as scrollable.
  const listMax = members.length > visibleRows ? (visibleRows + 0.5) * PERSON_ROW_PX : undefined;

  return (
    <section
      aria-labelledby={headingId}
      className={cn("relative w-full max-w-[440px] rounded-[16px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border),0_12px_32px_-16px_rgb(0_0_0/0.25)] sm:p-5", className)}
    >
      <MotionStyle />
      <h2 id={headingId} className="truncate text-[15px] leading-6 font-semibold tracking-[-0.005em]" title={`Share “${title}”`}>
        Share “{title}”
      </h2>

      {/* The chip field */}
      <div className="relative mt-3">
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              e.preventDefault();
              field.current?.focus();
            }
          }}
          className={cn(
            "flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-[10px] bg-background px-2 py-1.5 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur-fast)",
            "focus-within:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            invalid.length > 0 && "shadow-[0_0_0_1px_color-mix(in_oklch,var(--destructive)_55%,transparent)]",
          )}
        >
          {chips.map((c, i) => {
            const isMarked = marked && i === chips.length - 1;
            return (
              <span
                key={c.key}
                data-su-m="pop"
                title={c.contact?.email ?? c.text}
                className={cn(
                  "inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full pr-0.5 pl-1 text-[12.5px] pointer-coarse:h-8",
                  c.problem ? cn("bg-destructive/10", DANGER_INK) : "bg-muted text-foreground",
                  isMarked && (c.problem ? "ring-2 ring-destructive/60" : "ring-2 ring-ring"),
                )}
              >
                {c.problem ? (
                  <AlertGlyph className="ml-1" />
                ) : (
                  <Avatar size="xs" decorative label={c.contact?.name ?? c.contact?.email ?? c.text} src={c.contact?.src} />
                )}
                {c.problem && !c.contact ? (
                  <button type="button" onClick={() => editChip(c)} className={cn("min-w-0 truncate rounded-[4px]", focusRing)} aria-label={`Edit ${c.text}, not a valid address`}>
                    {c.text}
                  </button>
                ) : (
                  <span className="min-w-0 truncate">{c.text}</span>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${c.text}`}
                  onClick={() => removeChip(c.key)}
                  className={cn("grid size-5 flex-none place-items-center rounded-full opacity-70 hover:bg-[color-mix(in_srgb,currentColor_12%,transparent)] hover:opacity-100 pointer-coarse:size-7", focusRing)}
                >
                  <XGlyph />
                </button>
              </span>
            );
          })}
          <input
            ref={field}
            id={fieldId}
            role="combobox"
            aria-label={`Invite someone to ${title}`}
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={open ? `${listboxId}-${activeIndex}` : undefined}
            aria-invalid={invalid.length > 0 || undefined}
            aria-describedby={invalid.length || sendError ? problemId : undefined}
            value={text}
            disabled={sending}
            placeholder={chips.length ? "Add another" : "Invite by name or address"}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setMarked(false);
            }}
            onChange={(e) => {
              setText(e.target.value);
              setActive(0);
              setMarked(false);
            }}
            onKeyDown={onKey}
            onPaste={onPaste}
            className="h-7 min-w-[8rem] flex-1 bg-transparent px-1.5 text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground pointer-coarse:text-base"
          />
        </div>

        {/* Suggestions */}
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Suggested people"
          hidden={!open}
          className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3)] motion-safe:animate-[su-m-arrive_var(--su-dur-fast)_var(--su-ease-out)_backwards]"
        >
          {suggestions.map((p, i) => (
            <li
              key={p.email}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(p)}
              onPointerMove={() => i !== activeIndex && setActive(i)}
              className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-1.5 aria-selected:bg-muted"
            >
              <Avatar size="sm" decorative label={p.name ?? p.email} src={p.src} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{p.name ?? p.email}</span>
                {p.name && <span className="block truncate text-[12px] text-muted-foreground">{p.email}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Fold open={invalid.length > 0 || !!sendError}>
        <p id={problemId} className={cn("flex items-start gap-1.5 pt-2 text-[12.5px] leading-[1.45]", DANGER_INK)}>
          <AlertGlyph className="mt-0.5" />
          <span className="min-w-0 break-words">{sendError || (invalid.length === 1 ? invalid[0]!.problem : `${invalid.length} can’t be invited: ${invalid.map((c) => c.problem).join(". ")}.`)}</span>
        </p>
      </Fold>

      {/* Invite row */}
      <Fold open={chips.length > 0}>
        {/* One row that cannot strand a sentence: the permission menu reads "as Editor", the button carries the count. */}
        <div className="flex items-center justify-end gap-2 pt-3">
          <div className="flex items-center gap-2">
            <Menu
              aria-label="Role for the invite"
              align="end"
              role="menu"
              items={roleItems(inviteRole, false)}
              onSelect={(it) => setInviteRole(it.id as GrantRole)}
              trigger={<RoleTrigger label={`as ${roleLabel(inviteRole)}`} name="Invite role" />}
            />
            <Button size="sm" onClick={() => void invite()} aria-disabled={invalid.length > 0 || undefined} disabled={sending} className={cn(sending && "disabled:opacity-100")}>
              {sending ? (
                <>
                  <Spinner className="size-3.5" label="" />
                  Sending
                </>
              ) : valid.length > 1 ? (
                `Invite ${valid.length}`
              ) : (
                "Invite"
              )}
            </Button>
          </div>
        </div>
      </Fold>

      {/* The people on it */}
      <h3 className="mt-4 flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
        Shared with <Odometer value={members.length} className="tabular-nums text-foreground/70" />
      </h3>
      <ul
        ref={listRef}
        aria-label="Shared with"
        onScroll={checkMore}
        className="-mx-2 mt-1 overflow-y-auto overscroll-contain px-2"
        // A fade at the bottom while more people sit below the fold; it lifts once you reach the last one.
        style={{ maxHeight: listMax, maskImage: moreBelow ? "linear-gradient(to bottom, #000 calc(100% - 28px), transparent)" : undefined }}
      >
        {rows.map((row) => {
          const m = row.item;
          const isSelf = m.id === selfId;
          const name = m.name ?? m.email;
          const tinted = fresh.includes(m.id);
          return (
            <RowShell key={row.key} row={row} innerClassName={cn("-mx-2 flex min-w-0 items-center gap-3 rounded-[10px] px-2 py-2", tinted && "su-m-flash")}>
              <Avatar size="md" label={name} src={m.src} decorative />
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-baseline gap-1.5 text-[13.5px] leading-5">
                  <span className="truncate font-medium" title={name}>
                    {name}
                  </span>
                  {isSelf && <span className="flex-none text-muted-foreground">(you)</span>}
                </p>
                <p className="flex min-w-0 items-center gap-1.5 text-[12px] leading-4 text-muted-foreground">
                  {m.pending && <span className="flex-none rounded-full bg-muted px-1.5 text-[11px] leading-4 font-medium">Pending</span>}
                  <span className="truncate" title={m.email}>
                    {m.email}
                  </span>
                </p>
              </div>
              {m.role === "owner" ? (
                <span className="flex-none pr-1.5 text-[12.5px] text-muted-foreground">Owner</span>
              ) : (
                <Menu
                  aria-label={`Access for ${name}`}
                  align="end"
                  items={roleItems(m.role, !isSelf)}
                  onSelect={(it) => (it.id === "remove" ? remove(m) : changeRole(m, it.id as GrantRole))}
                  trigger={
                    <RoleTrigger
                      label={roleLabel(m.role)}
                      name={`Role for ${name}`}
                      buttonRef={(n: HTMLButtonElement | null) => {
                        if (n) rowTriggers.current.set(m.id, n);
                        else rowTriggers.current.delete(m.id);
                      }}
                    />
                  }
                />
              )}
            </RowShell>
          );
        })}
      </ul>
      {members.length === 0 && <p className="py-3 text-[12.5px] text-muted-foreground">Only you can open it for now. Add people above.</p>}

      {/* Undo */}
      <Fold open={!!undo}>
        <div
          onPointerEnter={() => setHoldUndo(true)}
          onPointerLeave={() => setHoldUndo(false)}
          onFocus={() => setHoldUndo(true)}
          onBlur={() => setHoldUndo(false)}
          className="pt-2"
        >
          <div className="flex min-w-0 items-center gap-2 rounded-[10px] bg-muted px-3 py-2 text-[12.5px]">
            <span className="min-w-0 flex-1 truncate" title={undo ? `Removed ${undo.member.name ?? undo.member.email}` : undefined}>
              Removed {undo?.member.name ?? undo?.member.email}
            </span>
            <button ref={undoBtn} type="button" onClick={restore} className={cn("flex-none rounded-[6px] px-1.5 py-0.5 font-medium text-foreground underline-offset-2 hover:underline", focusRing)}>
              Undo
            </button>
          </div>
        </div>
      </Fold>

      {/* Link sharing */}
      <h3 className="mt-4 text-[12.5px] font-medium text-muted-foreground">Link sharing</h3>
      <div className="mt-1.5 flex min-w-0 items-start gap-3">
        <span
          key={accessTurn}
          data-su-m={accessTurn > 0 ? "pop" : undefined}
          className={cn("mt-0.5 grid size-9 flex-none place-items-center rounded-full", access === "link" ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_12%,transparent)] text-foreground" : "bg-muted text-muted-foreground")}
        >
          {access === "link" ? <Globe /> : <Lock />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Menu
              aria-label="Link sharing"
              items={accessItems}
              onSelect={(it) => {
                const next = it.id as ShareGeneralAccess;
                if (next === access) return;
                setAccess(next);
                say(next === "link" ? `Anyone holding the link ${roleVerb(linkRole)}` : "Invite only: just the people listed can open it");
              }}
              trigger={
                <button type="button" aria-label={`Link sharing: ${access === "link" ? "Anyone holding the link" : "Invite only"}`} className={cn("-ml-1 inline-flex h-7 items-center gap-1 rounded-[8px] px-1 text-[13.5px] font-medium hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] aria-expanded:bg-muted pointer-coarse:h-9", focusRing)}>
                  <SwapText value={access}>{access === "link" ? "Anyone holding the link" : "Invite only"}</SwapText>
                  <Chevron />
                </button>
              }
            />
            {access === "link" && (
              <span data-su-m={accessTurn > 0 ? "arrive" : undefined} className="ml-auto inline-flex">
                <Menu
                  aria-label="Link role"
                  align="end"
                  items={roleItems(linkRole, false)}
                  onSelect={(it) => {
                    const r = it.id as GrantRole;
                    if (r === linkRole) return;
                    setLinkRole(r);
                    say(`Anyone holding the link ${roleVerb(r)}`);
                  }}
                  trigger={<RoleTrigger label={roleLabel(linkRole)} name="Link holders" />}
                />
              </span>
            )}
          </div>
          <p className="truncate text-[12.5px] leading-5 text-muted-foreground" title={linkLine}>
            <SwapText value={linkLine}>{linkLine}</SwapText>
          </p>
        </div>
      </div>

      {(link || onDone) && (
        <div className="mt-4 flex items-center justify-between gap-2">
          {link ? (
            <Button variant="secondary" size="sm" onClick={() => void copyLink()} aria-label={copy === "copied" ? "Link copied" : copy === "failed" ? "Couldn’t copy the link" : "Copy link"}>
              {/* A block grid (no line box, so no strut below the baseline): the three faces stack and the widest sets the width. */}
              <span className="grid leading-none">
                {(["idle", "copied", "failed"] as const).map((state) => (
                  <span key={state} aria-hidden="true" className={cn("col-start-1 row-start-1 flex items-center justify-center gap-1.5 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", copy === state ? "opacity-100" : "invisible opacity-0")}>
                    {state === "idle" ? <LinkGlyph /> : state === "copied" ? <CheckGlyph /> : <AlertGlyph className="size-4 text-destructive" />}
                    {state === "idle" ? "Copy link" : state === "copied" ? "Link copied" : "Couldn’t copy"}
                  </span>
                ))}
              </span>
            </Button>
          ) : (
            <span />
          )}
          {onDone && (
            <Button size="sm" onClick={onDone}>
              Done
            </Button>
          )}
        </div>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}

export default ShareAccess;
