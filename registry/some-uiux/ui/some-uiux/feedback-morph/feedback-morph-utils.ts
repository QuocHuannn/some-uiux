/** Pure parts of Feedback Morph: sizing and the send state. No React. */

export type FeedbackStatus = "idle" | "sending" | "failed" | "sent";

/** The open form's width: `width`, clamped to the room beside the button less 16px, and never narrower than the button. */
export function clampWidth(width: number, room: number, button: number): number {
  return Math.max(button, Math.min(width, room - 16));
}

/** Room beside the button on the side the form grows toward. */
export function roomBeside(rect: { left: number; right: number }, viewport: number, align: "start" | "end"): number {
  return align === "start" ? viewport - rect.left : rect.right;
}

/** Whether Send can be pressed: a note or a mood, and not while sending. */
export function canSend(message: string, mood: string | undefined, status: FeedbackStatus): boolean {
  return status !== "sending" && (message.trim().length > 0 || mood !== undefined);
}

/** The polite status line for a state. */
export const STATUS_TEXT: Record<FeedbackStatus, string> = { idle: "", sending: "Sending feedback", failed: "Couldn't send feedback", sent: "Feedback sent" };
