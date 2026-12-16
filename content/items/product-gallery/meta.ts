import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "product-gallery",
  title: "Product Gallery",
  description:
    "The photo and picker half of a product page. Swipe or step through the main photo, or rest the mouse on it to look through a lens that magnifies the spot under it; pick a photo from the thumbnails; choose a colour and its photos fade in from a soft blur; choose a size, with the ones sold out in that colour struck through. Press the photo to open it full screen, where a press zooms in and the zoom follows the pointer.",
  section: "Components",
  category: "Media",
  usedFor: ["Product detail pages with a few photos per colour and a size choice", "Stores where people need to look closely at texture, stitching or print", "Showing which sizes are out in each colour without hiding them"],
  examples: [{ title: "Product Gallery", controls: ["Lens", "Magnify on hover", "Picked"], registry: ["product-gallery", "button", "switch"] }],
  registry: ["product-gallery"],
  props: [
    {
      title: "ProductGallery",
      rows: [
        { name: "colors", type: "ProductGalleryColor[]", default: "required", description: "{ value, label, swatch, images, soldOut? }. swatch is any CSS background; images are { src, alt, srcSet? } for that colour." },
        { name: "sizes", type: "ProductGallerySize[]", description: "Each is { value, label, soldOut? }; set soldOut to true (out in all colours) or to the colour values it is out in." },
        { name: "color / defaultColor / onColorChange", type: "string", default: "- / first colour / -", description: "Pass color to own the choice." },
        { name: "size / defaultSize / onSizeChange", type: "string | null", default: "- / null / -", description: "onSizeChange also fires with null when a colour change sells the picked size out." },
        { name: "index / defaultIndex / onIndexChange", type: "number", default: "- / 0 / -", description: "The photo on show." },
        { name: "zoom", type: "number", default: "2.5", description: "Magnification of the lens and the full-screen zoom." },
        { name: "magnifier", type: "boolean", default: "true", description: "The lens under the mouse (never on touch)." },
        { name: "aspectRatio", type: "number", default: "4 / 5", description: "Width / height of the main photo, the thumbnails and the full-screen frame." },
        { name: "label", type: "string", default: "\"Product photos\"", description: "Product name: names the gallery and the viewer." },
        { name: "header / footer", type: "ReactNode", description: "Above the pickers (name, price, copy) and below them (the buy button, delivery notes)." },
      ],
    },
    {
      title: "isSoldOut",
      rows: [{ name: "isSoldOut(size, color)", type: "(ProductGallerySize, string) => boolean", description: "True when the size can't be bought in that colour; handy for your own buy button or messages." }],
    },
  ],
  handles: [
    "The photo strip tracks the finger exactly, resists past the first and last photo and lands on the next photo after a quarter of the width or a flick; vertical swipes stay with the page",
    "The lens trails the mouse slightly (time step capped at 64ms) and shows the same image at the zoom factor, so nothing extra loads",
    "A colour change remounts the strip so every photo fades in from a blur; a picked size that can't be had in the newly chosen colour is cleared and announced",
    "Sold-out sizes stay visible (dashed and struck through), are skipped by the arrow keys and ignore presses",
    "The full-screen frame expands from where the photo sits on the page and returns there; Escape zooms out first, then closes, and focus returns to the photo",
    "Side by side from 680px of container width, stacked below it",
  ],
  states: [
    { state: "Photo changes", moves: "The strip glides to the photo", timing: "410ms glide" },
    { state: "Lens", moves: "Fades in under the mouse and trails it", timing: "120ms fade" },
    { state: "Colour changes", moves: "Photos fade in from a blur", timing: "280ms" },
    { state: "Full screen opens / closes", moves: "Frame grows from the photo and shrinks back", timing: "420ms / 280ms" },
    { state: "Zoom in full screen", moves: "Scales to the zoom factor around the pointer and follows it", timing: "410ms glide" },
    { state: "Reduced motion", moves: "Strip and zoom jump, the viewer fades, no blur", timing: "0ms" },
  ],
  worksWith: [
    { slug: "template-storefront", title: "Storefront template", note: "A whole shop to put the gallery in." },
    { slug: "photo-grid", title: "Photo Grid", note: "A library of photos without variants." },
    { slug: "lightbox", title: "Lightbox", note: "Full-size viewing for a set of images." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The big photo is a button; its name joins the alt text, its position (photo 2 of 3) and \"Open full screen\". Left and Right on it change the photo. Thumbnails are a tablist, and colours and sizes are radio groups with one tab stop each: arrows move and pick, Home and End jump. Sold-out sizes are aria-disabled and named as sold out in the colour.",
        "The full-screen view is a modal dialog with focus on Close; Left and Right change the photo, Z or + toggles the zoom, Escape zooms out and then closes. Photo changes and colour changes (with a cleared size) are read out politely.",
      ],
    },
  ],
  whenToUse: ["A product page with photos per colour and a size choice.", "Photos with fine detail worth a closer look."],
  whenNotToUse: ["A gallery with no variants: use [Photo Grid](/docs/photo-grid) or [Lightbox](/docs/lightbox).", "Marketing slides: use [Carousel](/docs/carousel)."],
};

export default meta;
