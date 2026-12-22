"use client";

import { useState } from "react";
import { GripTextarea } from "@/components/ui/some-uiux/grip-textarea/grip-textarea";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In a form";

export default function InAFormExample() {
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const short = reason.trim().length < 20;
  return (
    <form
      noValidate
      className="mx-auto grid w-full max-w-[440px] gap-5 py-6"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        setSent(!short);
        if (short) document.getElementById("return-reason")?.focus();
      }}
    >
      <GripTextarea
        id="return-reason"
        name="reason"
        label="What is wrong with the chair?"
        hint="Which part, and when you noticed it. A sentence or two is enough."
        error={tried && short ? "Tell us a little more, at least 20 characters." : undefined}
        defaultHeight={76}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
          setSent(false);
        }}
      />
      <GripTextarea label="Reply from the workshop" defaultHeight={76} disabled defaultValue="Not answered yet." />
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="text-[13px] text-muted-foreground">
          {sent ? "Return opened. We reply within two working days." : ""}
        </p>
        <Button type="submit">Open the return</Button>
      </div>
    </form>
  );
}
