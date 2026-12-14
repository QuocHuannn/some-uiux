/** Site-wide settings. */
export const SITE_NAME = "some-uiux";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://someuiux.ventrarocket.vn";
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/QuocHuannn/some-uiux";
/** Bugs and requests go to the repository's issues. */
export const ISSUES_URL = `${REPO_URL}/issues`;
/** Questions that don't fit an issue (accounts, privacy, sponsoring). */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "someuiux@ventrarocket.vn";
/** The link preview picture (Open Graph and X cards), served from public/. */
export const SOCIAL_IMAGE = { url: "/brand/social-preview.png", width: 1280, height: 640, alt: `${SITE_NAME}: the UI kit for AI products` };
