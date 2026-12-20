import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "avatar-upload",
  title: "Avatar Upload",
  description:
    "Swap a profile picture without leaving the page or opening a dialog. Choosing or dropping an image enlarges the circle into a framing stage: drag to position, pinch, scroll or slide to scale. Saving brings the circle back to avatar size, where a ring tracks the upload until the new picture lands with a small settle. Format, size and network problems show up beside the avatar together with a way to retry, and initials stand in whenever there is no picture.",
  section: "Components",
  category: "Forms",
  usedFor: ["The photo row of a profile or account settings page", "A workspace or team logo shown in a circle", "An onboarding step that asks for a photo", "A member card where an admin sets someone's picture"],
  examples: [
    { title: "Avatar Upload", controls: ["Upload", "Normal Slow", "Progress", "Reported Unknown", "State", "Default Disabled"], registry: ["avatar-upload"] },
    { title: "Onboarding step", controls: ["Size", "64 88 120"], registry: ["avatar-upload"] },
    { title: "Upload failure and retry", controls: ["Failure", "First try Every try", "Text", "Long Short"], registry: ["avatar-upload"] },
    { title: "Dither progress", controls: ["Progress", "Dither Ring", "Upload", "Slow Normal"], registry: ["avatar-upload"] },
  ],
  registry: ["avatar-upload"],
  props: [
    {
      rows: [
        { name: "name", type: "string", description: "The person's name. Gives the initials shown without a photo and the avatar button's accessible name. Required." },
        { name: "src", type: "string | null", description: "The current photo. A new value replaces the one shown; a photo that fails to load falls back to the initials." },
        {
          name: "onUpload",
          type: "(image: Blob, { onProgress, signal, file }) => Promise<string | void>",
          description:
            "Sends the cropped square to your storage. Feed onProgress a fraction from 0 to 1 and the ring fills with it; never calling it leaves the ring spinning. Return the saved file's address and the avatar switches to it once it has loaded; return nothing and the local crop stays on screen. A thrown Error puts its message under the label next to Try again. The signal fires when someone presses Cancel upload or the component goes away. Required.",
        },
        { name: "onRemove", type: "() => void", description: "Called after Remove. Without it there is no Remove button." },
        { name: "onError", type: "({ code, message }) => void", description: "Every error shown: code is \"type\", \"size\", \"decode\" or \"upload\". For logging." },
        { name: "accept", type: "string[]", default: "PNG, JPEG, WebP", description: "Accepted MIME types. The default hint lists them by name." },
        { name: "maxSize", type: "number", default: "5 MB", description: "Largest file in bytes, checked before the image is read, so a huge file is turned away at once." },
        { name: "size", type: "number", default: "88", description: "Avatar diameter at rest, in px. The crop circle is 184px." },
        { name: "outputSize", type: "number", default: "512", description: "Side of the square passed to onUpload. PNG stays PNG; anything else is encoded as JPEG at 92%." },
        { name: "label", type: "string", default: "\"Profile photo\"", description: "Heading beside the avatar; it names the group and wraps when long." },
        { name: "hint", type: "ReactNode", default: "limit and types", description: "Helper text under the label, e.g. \"Square photos work best\"." },
        { name: "disabled", type: "boolean", description: "Blocks picking, dropping and removing; the avatar dims." },
        { name: "progressStyle", type: "\"ring\" | \"dither\"", default: "\"ring\"", description: "\"dither\" makes the photo its own progress bar: it starts as a two-tone ordered dither in the theme's ink and paper and fills in with real colour, cell by cell, as bytes go out. Uploads that report no progress, and failures, keep the ring." },
        { name: "ref", type: "Ref<AvatarUploadHandle>", description: "Two methods for your own triggers. open() brings up the system picker. selectFile(file) treats a File you already have (pasted, captured from a camera) exactly like a dropped one: validated, then cropped." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Type and size are checked before the image is decoded; an image that cannot be read gets its own message. Each message says what to do next.",
    "Dragging the photo tracks the pointer 1:1. Past an edge it follows at a falling rate, never more than a quarter of the circle, and springs back inside when you let go.",
    "Zooming keeps what you aim at under your hand: a mouse wheel or a trackpad pinch scales around the cursor, a two-finger touch pinch around the midpoint of the fingers. The slider and its − and + buttons scale around the middle of the circle.",
    "A stored URL from onUpload is loaded before it replaces the local crop, so the avatar never blinks empty.",
    "A failed upload keeps the cropped photo inset with the ring stopped in the danger colour; Try again resends the same image, Discard goes back to the photo you had.",
    "Every object URL the component makes is revoked when it is replaced, discarded or removed, and on unmount; an upload in flight is aborted on unmount.",
    "Dropping is accepted on the whole row, with the avatar highlighted while a file is over it. A drop during a crop or an upload is ignored.",
  ],
  states: [
    { state: "Open the crop", moves: "The avatar grows into the 184px crop circle where the stage opens; the tint and the dimmed overflow fade in", timing: "glide spring, 410ms" },
    { state: "Dragging and zooming", moves: "The photo moves under the circle 1:1; the dimmed overflow brightens while it moves", timing: "per frame, 200ms fade" },
    { state: "Past an edge", moves: "Rubber-band resistance up to a quarter of the circle, then a spring back inside on release", timing: "glide spring" },
    { state: "Uploading", moves: "The circle shrinks back, the photo insets to 84% under a light scrim and a ring fills with the reported progress, or turns while progress is unknown", timing: "glide spring; 1.1s turn" },
    { state: "Uploading, dither", moves: "The photo stays full size, drawn as a two-tone ordered dither; each reported step fills more cells with real colour over a short glide", timing: "280ms per step, ease out" },
    { state: "Success", moves: "The ring closes, a second ring widens by 12% and fades, and the photo springs back to full size", timing: "480ms ring, pop spring" },
    { state: "Failed", moves: "The ring stops where it was and turns to the danger colour; the message and Try again appear", timing: "glide" },
    { state: "Reduced motion", moves: "No grow, shrink or settle ring: the circle changes size at once and the waiting ring turns slowly", timing: "0ms; 3s turn" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings Layout", note: "Put it in the photo row of a settings section." },
    { slug: "image-cropper", title: "Image Cropper", note: "Rectangular or rotated crops on a large stage." },
    { slug: "uploader", title: "Uploader", note: "A queue of many files with per-file progress." },
    { slug: "avatar", title: "Avatar", note: "Displays the saved photo in lists, comments and menus." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "At rest there are up to three stops in order: the avatar itself, the primary button (its label depends on whether a photo exists) and Remove when it is offered. Pressing Enter or Space on the avatar brings up the system picker.",
        "Opening the crop moves focus to the crop circle: the arrow keys move the photo by 2% of the circle (Shift for 10%), + and - zoom, 0 resets, Enter saves and Escape cancels from anywhere in the crop. Saving keeps focus on the action button, which reads Cancel upload while it runs and Try again after a failure; cancelling and removing return focus to it.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The visible label names the whole control (role group). The avatar button's name includes the person, for example \"Change profile photo of Lena Okafor\", and the hint text describes it. While cropping, the circle takes focus and its accessible name spells out the current zoom and the keys that work there; the zoom slider is an ordinary range input that reads its value as a percentage.",
        "A polite live region speaks each step: photo loaded, uploading (then each quarter of progress), Photo updated, Photo removed, any cancel and any error. Screen readers never depend on the rings or the picture, which are hidden from them, because every state also appears as text; error text sits beside an alert icon.",
      ],
    },
  ],
  whenToUse: [
    "A single round photo or logo a person sets for themselves, where cropping and upload progress should happen in place.",
    "Settings and onboarding screens that already show the avatar and have room for a short row beside it.",
  ],
  whenNotToUse: [
    "Uploading a batch, attachments or anything that is not a portrait: [Uploader](/docs/uploader) handles queues of files.",
    "The picture needs a rectangle, a tilt or a big editing surface: [Image Cropper](/docs/image-cropper) is built for that.",
    "A full profile form with name, email and bio around the photo: use the [Settings Layout](/docs/settings-layout) profile block, which has a simpler avatar slot.",
  ],
};

export default meta;
