/**
 * Demo avatars: illustrated portraits of fictional people, one per name, the same every time. Files live in
 * /demo/avatars (sources in SOURCES.txt there); a name maps to `/demo/avatars/<first-last>.svg`. A name without its
 * own portrait gets one of the others, picked from the name, so a demo never shows a missing image. The CRM template
 * passes `avatarFor` so the record, the table and the timeline show faces; replace it with your own photos (or return
 * undefined and the avatars show initials).
 */

const PORTRAITS = [
  "aiko-tanaka",
  "ana-costa",
  "ivo-brandt",
  "jonah-feld",
  "jonas-berg",
  "lena-fischer",
  "leo-duarte",
  "linh-tran",
  "mara-lindqvist",
  "maya-okafor",
  "priya-nair",
  "priya-raman",
  "sana-whitfield",
  "theo-lindqvist",
  "tomas-ortega",
];

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The portrait URL for `name`. */
export function demoAvatar(name: string): string {
  const slug = slugify(name);
  const file = PORTRAITS.includes(slug) ? slug : PORTRAITS[hash(slug) % PORTRAITS.length];
  return `/demo/avatars/${file}.svg`;
}
