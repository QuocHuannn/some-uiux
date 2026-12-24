/** @registry name="some-uiux-field" type="lib" title="Field look" description="The shared look of text fields: hairline ring, soft focus ring and a red ring when invalid. Used by Input, Textarea, Select and Combobox." */
import { cn } from "@/lib/some-uiux/utils";

/**
 * Forced colours (Windows contrast themes) drop box-shadows, so the hairline ring and the focus ring vanish there. In that
 * mode only, the field draws a 1px system-colour outline instead (outside the box, like the ring: no layout shift), turning
 * Highlight and 2px while anything inside has focus, GrayText when disabled. Normal rendering is untouched.
 */
export const FORCED_COLORS_FIELD =
  "forced-colors:outline-1 forced-colors:outline-offset-0 forced-colors:outline-solid forced-colors:outline-[CanvasText] forced-colors:focus-within:outline-2 forced-colors:focus-within:outline-[Highlight] forced-colors:disabled:outline-[GrayText] forced-colors:has-[input:disabled]:outline-[GrayText]";

/** The surface of a field: card fill, a hairline ring and a whisper of shadow. */
export const SURFACE = cn(
  "bg-card text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-(--su-dur) ease-(--su-ease-out) dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
  FORCED_COLORS_FIELD,
);

/** Shared field look: hairline ring, soft focus ring, red when invalid. Put it on a native input, select or textarea. */
export const fieldClass = cn(
  "w-full min-w-0 rounded-[min(9px,calc(var(--radius,1rem)*99))] text-[13.5px] outline-none",
  SURFACE,
  "placeholder:text-muted-foreground",
  "focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
  "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
  // Invalid and focused: a firmer ring and a stronger halo, so the field you are typing in stands out from the other invalid ones.
  "aria-invalid:focus-visible:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
  "disabled:cursor-not-allowed disabled:opacity-50",
);
