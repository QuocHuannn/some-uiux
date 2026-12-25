---
name: some-uiux-style-kits
description: Start a new site or restyle a page from a some-uiux style kit, a finished page whose items, colours and fonts were chosen together and checked by eye. Use when someone asks for a whole site (a landing page, an AI product, a dashboard, a developer tool, docs, a shop, a portfolio, a course) or describes a look ("clean", "dark and glowing", "terminal"), before picking single items.
---

# Building from a some-uiux style kit

A style kit is one kind of site in one style: real pages, one item for each place on them, a colour theme and fonts. A person looked at every kit in light and dark, on a desktop and a phone, before it was published. Your job is to install one kit and change its words, not to design a new mix.

## 1. Read the list

Fetch `https://someuiux.ventrarocket.vn/kits.json`. Each entry in `kits` has:

- `siteType`, `family`, `tagline`: what it is for and how it looks.
- `label`: `verified`, `beta` (passed the same check, but new) or `recheck` (an item changed since the check; the pictures show the checked version).
- `page`: the page to show the user. `prompt`: the instructions for you. `shots`: the checked pictures.
- `install.newProject` and `install.existingTheme`: the two commands.
- `gaps`: what the kit does not cover.

Only what is in this list exists. If `kits` is empty, or none is for this kind of site, say so plainly and go on with the `some-uiux-choose-components` skill. Do not stretch a kit made for another kind of site.

## 2. Agree on one kit

- Choose by kind of site first, then by look.
- One kit fits and the user did not describe a look: name it, link its `page`, and go on.
- Two or more fit, or the user described the look in words: send two `page` links with one line on how they differ, and wait for the user to choose. Words like "modern" or "bold" mean different things to different people; the pictures settle it.

## 3. Install it

Fetch the kit's `prompt` and follow it. It has the command, the files, the reason for each item and the rules of that kit.

- New project, or one whose theme may be replaced: `install.newProject`. It writes the pages, items, colours and fonts. Keep its `--yes`: without a terminal to answer in, the CLI's question about the theme ends the install with nothing written and no error.
- A project with a theme to keep: `install.existingTheme`. It adds the pages and items only. Ask if you cannot tell which one the user wants.

Check that the files the prompt lists exist before you go on.

The project needs shadcn/ui (`components.json`). Ask before running `npx shadcn@latest init`.

## 4. Change the words, keep the look

- Replace every demo text, number, name and picture with the user's own. Ask for what you do not have; do not invent customers, quotes or figures. Photos whose address starts with `/demo/` are not installed and stay broken until you replace them.
- Use theme tokens only (`bg-primary`, `text-muted-foreground`), never raw colours. Add no fonts.
- Never mix two kits, and do not put a new kit together yourself.
- An item that is not in the kit's table: ask first, and say why it is needed. Never use one from its "Do not mix with" list.
- The accents are the one or two loud items of a kit; some kits have none on purpose. Do not add another.

## 5. Compare with the checked pictures

Run the project and take screenshots at 1280 px wide in light and dark, and at 390 px. Compare them with the kit's `shots`. The words will differ; spacing, colours, fonts, corners and the order of the sections should not.

If something looks different, tell the user what and where. Do not swap in another item to cover it.

## Pitfalls

- A dark kit in a light project: the prompt says which mode shows the kit best. Dark mode is the `dark` class on `<html>`.
- Installed files that already exist are skipped by the CLI. Do not pass `--overwrite` without asking: it replaces the user's edits.
- "Verified" is about the pages as installed. Once you change items or colours, do not describe the result as verified.
