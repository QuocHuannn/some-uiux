/**
 * The address of a file under /thumbs (pictures, clips, frames.json). The deploy stamps NEXT_PUBLIC_THUMBS_V per build:
 * every build re-takes the pictures under the same names, and the CDN in front of the preview keeps a file (and a
 * missing file's 404) for weeks, so the version keeps one deploy's pictures from being served for the next.
 */
const VERSION = process.env.NEXT_PUBLIC_THUMBS_V;

export const thumbUrl = (rel: string) => (VERSION ? `/thumbs/${rel}?v=${VERSION}` : `/thumbs/${rel}`);
