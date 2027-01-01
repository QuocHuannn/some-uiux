import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "email-composer",
  title: "Email Composer",
  description:
    "Write and send an email from your own product: people as chips with suggestions, Cc and Bcc, files that show how far they are, and Send later. Send counts down for a few seconds and can be stopped, asks about a missing attachment or subject, and never loses the draft when something fails.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["Writing to a customer, tenant or parent from the page about them", "A small mail client or shared inbox", "Reporting something, with photos"],
  examples: [
    { title: "Email Composer", controls: [], registry: ["email-composer"] },
    { title: "Write now, send later", controls: [], registry: ["email-composer"] },
    { title: "When the line is down", controls: ["Connection"], registry: ["email-composer"] },
  ],
  registry: ["email-composer"],
  props: [
    {
      title: "EmailComposer",
      rows: [
        { name: "onSend", type: "(draft: MailDraft) => void | Promise", default: "required", description: "{ to, cc, bcc, subject, body, attachments, sendAt }. Called after the pause. Return the promise of your request; if it rejects, the draft stays and Send tries again. With sendAt set, book the message on your server for that moment." },
        { name: "onDraftChange", type: "(draft: MailDraft) => void", description: "The message after every change, with the files that are up. Save it and pass it back as defaultDraft, so closing the page loses nothing. Empty once the message is sent or thrown away." },
        { name: "contacts", type: "MailContact[]", description: "{ name, email, avatar?, note?, timeZone? }. Suggested by name, address or note, accents ignored." },
        { name: "defaultDraft", type: "Partial<MailDraft>", description: "What is filled in at first: a reply, a template, a saved draft." },
        { name: "upload", type: "(file, onProgress, signal) => Promise<unknown>", description: "Sends one file and reports 0 to 1. What it resolves with comes back in attachments[].result. Without it there is no Attach button." },
        { name: "maxMB", type: "number", default: "25", description: "All files together. Those that no longer fit are refused by name." },
        { name: "undoSeconds", type: "number", default: "5", description: "How long Send can be stopped. Nothing leaves before that, unless the composer is taken off the page meanwhile: then it sends at once, because Send was pressed." },
        { name: "schedule / timeZone", type: "boolean / string", default: "true / the reader’s", description: "Offer Send later, and the zone its times are in." },
        { name: "from / title / headingLevel / locale / className", type: "string / ReactNode / 2 | 3 | 4 / string / string", default: "- / \"New message\" / 3 / \"en-US\" / -", description: "The sender line, the heading, and how times read." },
      ],
    },
    {
      title: "Helpers in email-composer-utils.ts",
      rows: [{ name: "readAddresses / isAddress / suggest / fileSize / mentionsFile", type: "functions", description: "The parsing and checks, for use elsewhere." }],
    },
  ],
  handles: [
    "Paste a list from anywhere: commas, semicolons, lines and Costa, Ana <ana@costa.pt> with or without quotes are all understood.",
    "Nobody can be on the message twice, whichever line they are on.",
    "An address that is not complete turns red; its menu takes it back into the field to correct.",
    "Send checks first and goes to the place to fix: no one to send it to, half an address, a file still on its way or failed, a time that has passed.",
    "A message that speaks of an attachment without having one, or has no subject, gets one question, not a refusal.",
    "While it counts down the message cannot be changed, so what you see is what goes.",
    "Throwing a draft away can be taken back.",
    "Files can be picked, dropped anywhere on the card or pasted into the message.",
  ],
  states: [
    { state: "Uploading", moves: "A line fills along the bottom of the file, with percent and size", timing: "with the upload" },
    { state: "File failed", moves: "Why, with Try again; the message waits for it", timing: "until you act" },
    { state: "Counting down", moves: "A ring drains beside Stop and Send now; the message fades back", timing: "5s" },
    { state: "Sent, booked, thrown away", moves: "One line in place of the card says what happened", timing: "none" },
    { state: "Not sent", moves: "A line under Send; everything is still there", timing: "until you act" },
  ],
  worksWith: [
    { slug: "grace-send", title: "Grace Send", note: "The pause before sending, on its own." },
    { slug: "snooze-picker", title: "Snooze Picker", note: "The times behind Send later." },
    { slug: "ai-email-draft", title: "AI Email Draft", note: "Let a model write the first version." },
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["In an address line, Up and Down choose a suggestion and Enter or Tab takes it; Enter or a comma ends an address you typed. Left or Backspace at the start goes to the chips, where the arrows move, Delete removes and Enter opens the menu.", "Command or Control with Enter sends, and Escape stops the countdown."] },
    { title: "Your server decides", paragraphs: ["The check here catches slips, not addresses that do not exist. Limit who may send, to whom and how often on the server, and scan files there."] },
  ],
  whenToUse: ["People write whole messages to one or a few addresses.", "The message leaves your product and cannot be recalled."],
  whenNotToUse: ["A chat or a comment: use [Chat Composer](/docs/chat-composer).", "A newsletter to thousands: that needs lists, consent and an unsubscribe link."],
};

export default meta;
