"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input, Textarea } from "@/components/ui/some-uiux/input";

export const title = "Delete with a reason";
export const flush = true;

const EVENT = "Spring seed swap";

export default function DeleteWithAReasonExample() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "wrong" | "deleting" | "failed" | "deleted">("idle");
  const refused = useRef(false);
  const name = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  const deleting = state === "deleting";

  // The button that opened the dialog is gone with the event: focus goes to the line that says so.
  useEffect(() => {
    if (state === "deleted") done.current?.focus();
  }, [state]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    if (typed.trim() !== EVENT) {
      setState("wrong");
      name.current?.focus();
      return;
    }
    setState("deleting");
    await new Promise((r) => setTimeout(r, 1200));
    // The first try fails, to show that the form is left as it was.
    if (!refused.current) {
      refused.current = true;
      setState("failed");
      return;
    }
    setOpen(false);
    setState("deleted");
  };

  return (
    <div className="mx-auto w-full max-w-md p-3 sm:py-8">
      {state === "deleted" ? (
        <p ref={done} tabIndex={-1} className="rounded-2xl border border-dashed px-4 py-6 text-center text-[13.5px] text-muted-foreground outline-none">
          {EVENT} is deleted. 38 people have been told{note.trim() ? ", with your note" : ""}.
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight">{EVENT}</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">Saturday 20 March, 38 people coming</p>
          </div>
          <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
            Delete event
          </Button>
        </div>
      )}
      <Dialog
        open={open}
        // Closing keeps what was typed. While the event is being deleted the dialog stays, so the answer has a place to land.
        onOpenChange={(next) => {
          if (!deleting) setOpen(next);
        }}
        title={`Delete ${EVENT}?`}
        description="This cannot be undone. Everyone who said yes gets an email."
        footer={
          <>
            <Button variant="secondary" aria-disabled={deleting || undefined} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" onClick={() => !deleting && setOpen(false)}>
              Keep event
            </Button>
            <Button variant="destructive" type="submit" form="delete-event" loading={deleting}>
              {deleting ? "Deleting" : "Delete event"}
            </Button>
          </>
        }
      >
        <form id="delete-event" noValidate onSubmit={submit} className="grid gap-4 pb-2">
          {state === "failed" && (
            <Alert tone="danger" title="The event was not deleted">
              The server was too busy to take it, and nobody has been told. Your note is still here: try again.
            </Alert>
          )}
          <Field id="delete-note" label="Note to the 38 people coming" optional>
            <Textarea id="delete-note" rows={3} value={note} readOnly={deleting} onChange={(e) => setNote(e.target.value)} placeholder="The hall is being repaired…" />
          </Field>
          <Field id="delete-name" label={`Type “${EVENT}” to confirm`} error={state === "wrong" ? `That does not match. Type ${EVENT}, with the capital S.` : undefined}>
            <Input
              ref={name}
              id="delete-name"
              autoComplete="off"
              value={typed}
              readOnly={deleting}
              onChange={(e) => {
                setTyped(e.target.value);
                if (state === "wrong") setState("idle");
              }}
            />
          </Field>
        </form>
      </Dialog>
    </div>
  );
}
