"use client";
/** @registry part-of="provider-keys" */
// Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/vault/{createProviderKeyModal.tsx,createProxyKeyModal.tsx} @9254d10. Modified by some-uiux.

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SecretField } from "@/components/ui/some-uiux/secret-field/secret-field";
import { Select } from "@/components/ui/some-uiux/select";
import { WINDOWS, keyError, maskKey, type LimitWindow, type ModelProvider, type NewProviderKey, type NewProxyKey, type ProviderKey, type ProxyLimitKind } from "./provider-keys-utils";

const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";

/** How money fields read: the currency symbol for their prefix and the locale for their digits. */
export interface MoneyFormat {
  symbol: string;
  locale: string;
}
const trash = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function Actions({ form, label, busy, onCancel, danger }: { form: string; label: string; busy: boolean; onCancel: () => void; danger?: boolean }) {
  return (
    <>
      <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
        Cancel
      </Button>
      <Button size="sm" type="submit" form={form} variant={danger ? "destructive" : "primary"} loading={busy}>
        {label}
      </Button>
    </>
  );
}

/** Runs `work`, keeps the dialog open with its message when it throws. */
function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (work: () => Promise<void> | void, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(message(e, fallback));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, reset: () => setError(null) };
}

export function AddKeyDialog({
  open,
  onClose,
  providers,
  scopes,
  providerId,
  onSubmit,
  money,
}: {
  open: boolean;
  onClose: () => void;
  providers: ModelProvider[];
  scopes: string[];
  providerId?: string;
  onSubmit: (input: NewProviderKey) => Promise<void>;
  money: MoneyFormat;
}) {
  const uid = useId();
  const [input, setInput] = useState<NewProviderKey>({ providerId: providerId ?? providers[0]?.id ?? "", name: "Production", key: "", scope: scopes[0] ?? "", monthlyLimit: null });
  const [tried, setTried] = useState(false);
  const { busy, error, run } = useSubmit();
  const provider = providers.find((p) => p.id === input.providerId);
  const kErr = keyError(input.key, provider);
  const nErr = input.name.trim() ? null : "Name the key, e.g. Production.";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (kErr || nErr) return;
    void run(() => onSubmit({ ...input, key: input.key.trim(), name: input.name.trim() }), "The key could not be added.");
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()} title="Add a provider key" description="Requests to this provider run on your account. After you add it, only the start and the last 4 characters are shown." footer={<Actions form={`${uid}-f`} label="Add key" busy={busy} onCancel={onClose} />}>
      <form id={`${uid}-f`} noValidate onSubmit={submit} className="flex flex-col gap-3.5 pb-2">
        <Field label="Provider" id={`${uid}-p`}>
          <Select id={`${uid}-p`} value={input.providerId} onChange={(e) => setInput({ ...input, providerId: e.target.value })} options={providers.map((p) => ({ value: p.id, label: p.name }))} />
        </Field>
        <Field label="Name" id={`${uid}-n`} error={tried ? nErr : null}>
          <Input id={`${uid}-n`} value={input.name} onChange={(e) => setInput({ ...input, name: e.target.value })} />
        </Field>
        <Field label="Key" id={`${uid}-k`} error={tried ? kErr : null} hint={provider?.keyPrefix ? `Starts with ${provider.keyPrefix}` : undefined}>
          <Input id={`${uid}-k`} type="password" autoComplete="off" spellCheck={false} data-autofocus placeholder={provider?.keyPrefix ? `${provider.keyPrefix}…` : "Paste the key"} value={input.key} onChange={(e) => setInput({ ...input, key: e.target.value })} className="font-mono" />
        </Field>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Use for" id={`${uid}-s`}>
            <Select id={`${uid}-s`} value={input.scope} onChange={(e) => setInput({ ...input, scope: e.target.value })} options={scopes} />
          </Field>
          <Field label="Monthly limit" optional id={`${uid}-l`}>
            <NumberField id={`${uid}-l`} prefix={money.symbol} locale={money.locale} min={1} step={50} stepper="none" placeholder="No limit" value={input.monthlyLimit} onValueChange={(v) => setInput({ ...input, monthlyLimit: v })} />
          </Field>
        </div>
        {error && (
          <p role="alert" className={ERROR}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

export function ReplaceKeyDialog({ open, onClose, target, provider, onSubmit }: { open: boolean; onClose: () => void; target?: ProviderKey; provider?: ModelProvider; onSubmit: (key: string) => Promise<void> }) {
  const uid = useId();
  const [key, setKey] = useState("");
  const [tried, setTried] = useState(false);
  const { busy, error, run } = useSubmit();
  const kErr = keyError(key, provider);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title={`Replace the ${provider?.name ?? ""} ${target?.name ?? ""} key`}
      description={target ? `The new key takes over at once; ${maskKey(target.prefix, target.last4)} is forgotten. Proxy keys keep working.` : undefined}
      footer={<Actions form={`${uid}-f`} label="Replace key" busy={busy} onCancel={onClose} />}
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!kErr) void run(() => onSubmit(key.trim()), "The key could not be replaced.");
        }}
      >
        <Field label="New key" id={`${uid}-k`} error={(tried && kErr) || error}>
          <Input id={`${uid}-k`} type="password" autoComplete="off" spellCheck={false} data-autofocus className="font-mono" value={key} onChange={(e) => setKey(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

export function LimitDialog({ open, onClose, target, label, onSubmit, money }: { open: boolean; onClose: () => void; target?: ProviderKey; label: string; onSubmit: (amount: number | null) => Promise<void>; money: MoneyFormat }) {
  const uid = useId();
  const [amount, setAmount] = useState<number | null>(target?.limit?.amount ?? null);
  const { busy, error, run } = useSubmit();
  return (
    <Dialog
      open={open}
      size="sm"
      onOpenChange={(o) => !o && !busy && onClose()}
      title="Monthly spend limit"
      description={`Requests on ${label} are refused once it has spent this much in a month. Leave it empty for no limit.`}
      footer={<Actions form={`${uid}-f`} label="Save limit" busy={busy} onCancel={onClose} />}
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => onSubmit(amount), "The limit could not be saved.");
        }}
      >
        <Field label="Limit per month" id={`${uid}-a`} error={error}>
          <NumberField id={`${uid}-a`} prefix={money.symbol} locale={money.locale} min={1} step={50} stepper="none" placeholder="No limit" data-autofocus value={amount} onValueChange={setAmount} />
        </Field>
      </form>
    </Dialog>
  );
}

export function ConfirmDialog({ open, onClose, title, description, action, onConfirm }: { open: boolean; onClose: () => void; title: string; description: ReactNode; action: string; onConfirm: () => Promise<void> }) {
  const uid = useId();
  const { busy, error, run } = useSubmit();
  return (
    <Dialog open={open} size="sm" onOpenChange={(o) => !o && !busy && onClose()} title={title} description={description} footer={<Actions form={`${uid}-f`} label={action} danger busy={busy} onCancel={onClose} />}>
      <form
        id={`${uid}-f`}
        onSubmit={(e) => {
          e.preventDefault();
          void run(onConfirm, "That did not work. Try again.");
        }}
      >
        {error && (
          <p role="alert" className={`${ERROR} pb-2`}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

type LimitDraft = { id: number; kind: ProxyLimitKind; quota: number | null; window: LimitWindow };

export function ProxyKeyDialog({
  open,
  onClose,
  keys,
  labelOf,
  onSubmit,
  money,
}: {
  open: boolean;
  onClose: () => void;
  keys: ProviderKey[];
  labelOf: (k: ProviderKey) => string;
  onSubmit: (input: NewProxyKey) => Promise<string>;
  money: MoneyFormat;
}) {
  const uid = useId();
  const [name, setName] = useState("");
  const [providerKeyId, setProviderKeyId] = useState(keys[0]?.id ?? "");
  const [limits, setLimits] = useState<LimitDraft[]>([{ id: 1, kind: "cost", quota: 50, window: "day" }]);
  const [tried, setTried] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const { busy, error, run } = useSubmit();
  const nErr = name.trim() ? null : "Name it after the app or person that uses it.";
  const lErr = limits.map((l) => (l.quota != null && l.quota > 0 ? null : "Above zero."));
  const set = (id: number, next: Partial<LimitDraft>) => setLimits((ls) => ls.map((l) => (l.id === id ? { ...l, ...next } : l)));

  if (secret)
    return (
      <Dialog
        open={open}
        onOpenChange={(o) => !o && onClose()}
        title={`${name.trim()} is ready`}
        description="Copy the key now and store it somewhere safe. It is not shown again; if it is lost, revoke it and create another."
        footer={
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="pb-2">
          <SecretField value={secret} label={`${name.trim()} proxy key`} revealMode="toggle" revealTimeout={30_000} prefix="auto" visibleEnd={4} />
        </div>
      </Dialog>
    );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title="Create a proxy key"
      description="Hand it to an app or a teammate instead of a provider key. Its requests run on the key you pick, inside the limits you set."
      footer={<Actions form={`${uid}-f`} label="Create key" busy={busy} onCancel={onClose} />}
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="flex flex-col gap-3.5 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (nErr || lErr.some(Boolean) || !providerKeyId) return;
          void run(async () => {
            setSecret(await onSubmit({ name: name.trim(), providerKeyId, limits: limits.map(({ kind, quota, window }) => ({ kind, quota: quota!, window })) }));
          }, "The key could not be created.");
        }}
      >
        <Field label="Name" id={`${uid}-n`} error={tried ? nErr : null}>
          <Input id={`${uid}-n`} placeholder="Support agent" data-autofocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Runs on" id={`${uid}-k`}>
          <Select id={`${uid}-k`} value={providerKeyId} onChange={(e) => setProviderKeyId(e.target.value)} options={keys.map((k) => ({ value: k.id, label: labelOf(k) }))} />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium">Limits</legend>
          {limits.map((l, i) => (
            <div key={l.id} className="flex flex-col gap-1">
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[7.5rem_minmax(0,1fr)_minmax(0,1fr)_auto]">
                <Select
                  size="sm"
                  aria-label={`Limit ${i + 1} kind`}
                  value={l.kind}
                  onChange={(e) => set(l.id, { kind: e.target.value as ProxyLimitKind, quota: e.target.value === "cost" ? 50 : 1000 })}
                  options={[
                    { value: "cost", label: "Spend" },
                    { value: "requests", label: "Requests" },
                  ]}
                  className="col-span-3 sm:col-span-1"
                />
                <NumberField
                  size="sm"
                  aria-label={`Limit ${i + 1} amount`}
                  prefix={l.kind === "cost" ? money.symbol : undefined}
                  locale={money.locale}
                  min={1}
                  stepper="none"
                  value={l.quota}
                  onValueChange={(v) => set(l.id, { quota: v })}
                  invalid={tried && !!lErr[i]}
                />
                <Select size="sm" aria-label={`Limit ${i + 1} window`} value={l.window} onChange={(e) => set(l.id, { window: e.target.value as LimitWindow })} options={WINDOWS} />
                <Button size="sm" variant="ghost" icon={trash} aria-label={`Remove limit ${i + 1}`} onClick={() => setLimits((ls) => ls.filter((x) => x.id !== l.id))} />
              </div>
              {tried && lErr[i] && <p className={ERROR}>{lErr[i]}</p>}
            </div>
          ))}
          {limits.length === 0 && <p className="text-[12.5px] text-muted-foreground">No limits: it can use everything the provider key allows.</p>}
          {limits.length < 4 && (
            <Button size="xs" variant="secondary" className="self-start" onClick={() => setLimits((ls) => [...ls, { id: Math.max(0, ...ls.map((x) => x.id)) + 1, kind: "requests", quota: 1000, window: "hour" }])}>
              Add limit
            </Button>
          )}
        </fieldset>
        {error && (
          <p role="alert" className={ERROR}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
