/** @registry part-of="chat-thread" */
/** Pure helpers for Chat Thread. No React. */

/** How far the viewport is from its end, in px (0 at the bottom). */
export const distanceFromBottom = (el: { scrollHeight: number; scrollTop: number; clientHeight: number }) => Math.max(0, el.scrollHeight - el.scrollTop - el.clientHeight);

/** "Jump to latest" or "3 new messages", for the button and its accessible name. */
export function jumpLabel(unseen: number): string {
  if (unseen <= 0) return "Jump to latest";
  return unseen === 1 ? "1 new message" : `${unseen > 99 ? "99+" : unseen} new messages`;
}

/** The accessible name of a message: who said it and when. */
export function messageName(role: "user" | "assistant" | "system", name: string | undefined, time: string | undefined): string {
  const who = name ?? (role === "user" ? "You" : role === "assistant" ? "Assistant" : "Notice");
  return time ? `${who}, ${time}` : who;
}
