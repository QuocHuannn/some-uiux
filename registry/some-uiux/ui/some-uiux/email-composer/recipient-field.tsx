"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/email-composer/email-composer.tsx at 5752467. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { isAddress, readAddresses, sameAddress, suggest, type MailContact, type MailField } from "./email-composer-utils";

const FIELD: Record<MailField, string> = { to: "To", cc: "Cc", bcc: "Bcc" };

/** One line of the envelope: chips and a text field that suggests people as you type. */
export function RecipientField({ field, value, contacts, names, taken, locale, onAdd, onRemove, onMove, onSay, extra, inputRef }: {
  field: MailField;
  value: readonly string[];
  contacts: readonly MailContact[];
  /** Names that came with a pasted address. */
  names: Readonly<Record<string, string>>;
  /** Everyone in To, Cc and Bcc, so nobody is suggested twice. */
  taken: readonly string[];
  locale: string;
  onAdd: (field: MailField, list: { email: string; name?: string }[]) => void;
  onRemove: (field: MailField, email: string) => void;
  onMove: (email: string, to: MailField) => void;
  onSay: (text: string) => void;
  extra?: ReactNode;
  inputRef?: (el: HTMLInputElement | null) => void;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = open ? suggest(contacts, text, taken) : [];
  const at = Math.min(active, matches.length - 1);
  const showing = matches.length > 0;

  // A removed chip takes its button with it: focus goes to a neighbour, or to the text field.
  const next = useRef<number | "input" | null>(null);
  useLayoutEffect(() => {
    if (next.current === null) return;
    const chips = root.current?.querySelectorAll<HTMLElement>("[data-chip]");
    const to = next.current === "input" ? null : chips?.[Math.min(chips.length - 1, next.current)];
    (to ?? input.current)?.focus();
    next.current = null;
  });

  const add = (list: { email: string; name?: string }[]) => {
    if (list.length) onAdd(field, list);
    setText("");
    setActive(0);
  };
  const commit = () => {
    if (text.trim()) add(readAddresses(text));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const go = (i: number) => {
      e.preventDefault();
      setActive((i + matches.length) % matches.length);
    };
    if (e.key === "ArrowDown" && showing) go(at + 1);
    else if (e.key === "ArrowUp" && showing) go(at - 1);
    else if ((e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) && showing && !e.metaKey && !e.ctrlKey && !isAddress(text.trim())) {
      e.preventDefault();
      add([matches[at]!]);
    } else if ((e.key === "Enter" || e.key === "," || e.key === ";") && !e.metaKey && !e.ctrlKey) {
      // A comma may still belong to a name in quotes.
      if (e.key !== "Enter" && /^"[^"]*$/.test(text.trim())) return;
      e.preventDefault();
      commit();
    } else if (e.key === "Escape" && showing) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if ((e.key === "Backspace" || e.key === "ArrowLeft") && !text && value.length) {
      e.preventDefault();
      root.current?.querySelectorAll<HTMLElement>("[data-chip]")[value.length - 1]?.focus();
    }
  };
  const remove = (email: string, i: number) => {
    next.current = value.length > 1 ? i : "input";
    onRemove(field, email);
  };
  const edit = (email: string) => {
    next.current = "input";
    onRemove(field, email);
    setText(email);
    setOpen(false);
  };
  const onChipKey = (e: KeyboardEvent<HTMLButtonElement>, email: string, i: number) => {
    const chips = root.current?.querySelectorAll<HTMLElement>("[data-chip]");
    if (e.key === "ArrowLeft") chips?.[Math.max(0, i - 1)]?.focus();
    else if (e.key === "ArrowRight") (chips?.[i + 1] ?? input.current)?.focus();
    else if (e.key === "Backspace" || e.key === "Delete") remove(email, i);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={root} data-field={field} className="relative flex items-start gap-2 border-b py-1.5 pr-2 pl-4 has-[input:focus-visible]:shadow-[inset_2px_0_0_var(--ring)]">
      <label htmlFor={`${id}-in`} className="w-13 shrink-0 pt-1.5 text-[13px] text-muted-foreground pointer-coarse:pt-2.5">
        {FIELD[field]}
      </label>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1" onClick={(e) => e.target === e.currentTarget && input.current?.focus()}>
        {value.length > 0 && (
          <ul aria-label={`${FIELD[field]}: ${value.length === 1 ? "1 person" : `${value.length} people`}`} className="contents">
            {value.map((email, i) => (
              <li key={email} className="flex max-w-full min-w-0">
                <Chip
                  email={email}
                  contact={contacts.find((c) => sameAddress(c.email, email))}
                  name={names[email.toLowerCase()]}
                  field={field}
                  locale={locale}
                  onKeyDown={(e) => onChipKey(e, email, i)}
                  onRemove={() => remove(email, i)}
                  onEdit={() => edit(email)}
                  onMove={(to) => {
                    next.current = "input";
                    onMove(email, to);
                  }}
                  onSay={onSay}
                />
              </li>
            ))}
          </ul>
        )}
        <input
          ref={(el) => {
            input.current = el;
            inputRef?.(el);
          }}
          id={`${id}-in`}
          type="text"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showing}
          aria-controls={showing ? `${id}-list` : undefined}
          aria-activedescendant={showing ? `${id}-${at}` : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          onPaste={(e) => {
            const list = readAddresses(e.clipboardData.getData("text"));
            // One plain word goes in as text; a list or a full address becomes chips.
            if (!list.some((r) => isAddress(r.email))) return;
            e.preventDefault();
            // What was typed so far stays in the field.
            const { selectionStart, selectionEnd } = e.currentTarget;
            const rest = `${text.slice(0, selectionStart ?? 0)}${text.slice(selectionEnd ?? 0)}`.trim();
            add(list);
            setText(rest);
          }}
          onBlur={() => {
            setOpen(false);
            commit();
          }}
          className={cn("h-7 flex-1 bg-transparent px-1 text-[14px] outline-none pointer-coarse:h-10 pointer-coarse:text-[16px]", text || !value.length ? "min-w-28" : "min-w-6")}
        />
      </div>
      {extra}
      {showing && (
        <ul id={`${id}-list`} role="listbox" aria-label="People" className="absolute top-full left-3 z-30 -mt-0.5 w-80 max-w-[calc(100%-1.5rem)] rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg">
          {matches.map((c, i) => (
            <li
              key={c.email}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              // Before blur, which would turn the half-typed text into a chip.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                add([c]);
                input.current?.focus();
              }}
              onPointerMove={() => i !== at && setActive(i)}
              className={cn("flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5", i === at && "bg-muted")}
            >
              <Avatar label={c.name} src={c.avatar} size="md" shape="circle" decorative />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] leading-tight font-medium">{c.name}</span>
                <span className="mt-0.5 block truncate text-[12px] leading-tight text-muted-foreground">
                  {c.email}
                  {c.note && `, ${c.note}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const Cross = () => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3">
    <path d="m3.5 3.5 7 7M10.5 3.5l-7 7" />
  </svg>
);

function Chip({ email, contact, name, field, locale, onKeyDown, onRemove, onEdit, onMove, onSay }: { email: string; contact?: MailContact; name?: string; field: MailField; locale: string; onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void; onRemove: () => void; onEdit: () => void; onMove: (to: MailField) => void; onSay: (text: string) => void }) {
  const ok = isAddress(email);
  const label = contact?.name ?? name ?? email;
  const [open, setOpen] = useState(false);
  // Read while the menu is open, in the browser.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!open) return;
    const read = () => setNow(new Date());
    read();
    const t = setInterval(read, 15_000);
    return () => clearInterval(t);
  }, [open]);
  const local = contact?.timeZone && now ? new Intl.DateTimeFormat(locale, { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: contact.timeZone }).format(now) : null;
  const items: MenuItem[] = [
    { id: "edit", label: "Edit address" },
    ...(["to", "cc", "bcc"] as const).filter((f) => f !== field).map((f) => ({ id: f, label: `Move to ${FIELD[f]}` })),
    { id: "copy", label: "Copy address" },
    { id: "remove", label: "Remove" },
  ];
  return (
    <span className={cn("inline-flex h-7 max-w-full min-w-0 items-center rounded-full pointer-coarse:h-10", ok ? "bg-muted" : "bg-red-500/10 text-red-700 dark:text-red-300")}>
      <Menu
        aria-label={label}
        open={open}
        onOpenChange={setOpen}
        items={ok ? items : items.filter((i) => i.id === "edit" || i.id === "remove")}
        header={
          <div className="max-w-64 px-2 pt-1.5 pb-1.5">
            <p className="text-[13px] font-medium [overflow-wrap:anywhere]">{ok ? email : "This is not a full address"}</p>
            {(contact?.note || local) && (
              <p className="text-[12.5px] text-muted-foreground">
                {contact?.note}
                {contact?.note && local && <br />}
                {local && `${local} there`}
              </p>
            )}
          </div>
        }
        onSelect={(item) => {
          if (item.id === "edit") onEdit();
          else if (item.id === "remove") onRemove();
          else if (item.id === "copy") writeClipboard(email).then(() => onSay(`${email} copied.`), () => onSay("The browser did not allow copying."));
          else onMove(item.id as MailField);
        }}
        trigger={
          <button type="button" data-chip="" onKeyDown={onKeyDown} className={cn("flex h-full min-w-0 cursor-pointer items-center gap-1.5 rounded-full pr-1 text-[13px]", contact || name ? "pl-0.5" : "pl-2.5", focusRing)}>
            {ok && (contact || name) && <Avatar label={label} src={contact?.avatar} size="sm" shape="circle" decorative />}
            {!ok && <span className="sr-only">Not a full address: </span>}
            <span className="truncate">{label}</span>
          </button>
        }
      />
      {/* For the pointer; the keyboard has Delete, and the menu has Remove. */}
      <button type="button" tabIndex={-1} aria-label={`Remove ${label}`} onClick={onRemove} className="mr-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full opacity-60 hover:bg-foreground/10 hover:opacity-100 pointer-coarse:size-9">
        <Cross />
      </button>
    </span>
  );
}
