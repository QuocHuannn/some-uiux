"use client";

import { useState } from "react";
import { OtpInput, type OtpStatus } from "@/components/ui/some-uiux/otp-input";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "OTP Input";

export default function OtpInputExample() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<OtpStatus>("idle");

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-6 pt-[17px] pb-[13px] sm:grid-cols-2">
      <div className="flex flex-col items-start gap-[5px]">
        <label htmlFor="otp-code" className="text-[13px] font-medium text-foreground">
          Verification code
        </label>
        <OtpInput
          id="otp-code"
          length={6}
          groups={[3, 3]}
          value={code}
          onValueChange={setCode}
          status={status}
          onStatusChange={setStatus}
          verifiedLabel="Verified"
          onVerify={(c, signal) =>
            new Promise<boolean>((resolve, reject) => {
              const t = setTimeout(() => resolve(c === "246810"), 900);
              signal.addEventListener("abort", () => {
                clearTimeout(t);
                reject(signal.reason);
              });
            })
          }
        />
        <p className="text-[12px] text-muted-foreground">Sent to ••• 4821. Try 246810, or any other code to see a miss.</p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-[5px]"
          onClick={() => {
            setCode("");
            setStatus("idle");
          }}
        >
          Clear
        </Button>
      </div>
      <div className="flex flex-col gap-[23px]">
        <div className="flex flex-col items-start gap-[5px]">
          <label htmlFor="otp-recovery" className="text-[13px] font-medium text-foreground">
            Recovery key
          </label>
          <OtpInput id="otp-recovery" length={8} groups={[4, 4]} mode="alphanumeric" mask />
          <p className="text-[12px] text-muted-foreground">Letters and digits, hidden as you type.</p>
        </div>
        <div className="flex flex-col items-start gap-[9px]">
          <span className="text-[13px] font-medium text-foreground">PIN (disabled)</span>
          <OtpInput length={4} size="lg" defaultValue="12" disabled aria-label="PIN" />
        </div>
      </div>
    </div>
  );
}
