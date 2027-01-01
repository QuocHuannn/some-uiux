/**
 * Does in a same-origin frame what a press at this place (in the frame's own pixels) would have done there. For a page that
 * lies under a sheet so that it cannot catch the reader's wheel: the press that wakes it is not lost.
 */
export function clickThrough(frame: HTMLIFrameElement, x: number, y: number) {
  const at = frame.contentDocument?.elementFromPoint(x, y);
  const control = at?.closest<HTMLElement>("a, button, input, textarea, select, label, summary, [role], [tabindex]");
  frame.focus({ preventScroll: true });
  control?.focus({ preventScroll: true });
  // An SVG has no click() of its own; what it stands in has.
  (control ?? at?.closest<HTMLElement>("div, p, li, section, main"))?.click();
}
