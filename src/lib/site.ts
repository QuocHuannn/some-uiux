/** Site-wide settings. */
export const SITE_NAME = "some-uiux";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://someuiux.ventrarocket.vn";
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/QuocHuannn/some-uiux";
/** Bugs and requests go to the repository's issues. */
export const ISSUES_URL = `${REPO_URL}/issues`;
/** Questions that don't fit an issue (accounts, privacy, sponsoring). */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "someuiux@ventrarocket.vn";
/** What the kit is, in the words of the homepage's headline, which breaks between the two. */
export const SITE_LINE = ["A free React UI kit", "for you and your agent"] as const;
/** The title of the homepage and of its link preview. */
export const SITE_TITLE = `${SITE_NAME}: ${SITE_LINE.join(" ").replace(/^A/, "a")}`;
/** The link preview picture (Open Graph and X cards), served from public/. */
export const SOCIAL_IMAGE = { url: "/brand/social-preview.png", width: 1280, height: 640, alt: SITE_TITLE };
