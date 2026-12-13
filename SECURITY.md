# Security policy

## Supported versions

some-uiux is copied into your project as source, so there are no installed versions to patch. Fixes land in the latest release on `main` and in the registry at `https://someuiux.ventrarocket.vn/r/`. To take a fix, re-add the item with `npx shadcn@latest add <item> --overwrite` (review the diff before you commit it).

| Version | Supported |
| --- | --- |
| Latest release on `main` | Yes |
| Older releases | No |

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Report it privately through GitHub: go to the repository's **Security** tab and choose **[Report a vulnerability](https://github.com/QuocHuannn/some-uiux/security/advisories/new)**. This opens a private security advisory that only the maintainer can see.

Include as much of this as you can:

- the affected item(s) or part of the site, and the version or commit;
- what an attacker can do, and under which conditions;
- steps or a minimal project that reproduces it;
- a suggested fix, if you have one.

## What to expect

- An acknowledgement within 3 working days.
- An assessment, and a plan or a request for more detail, within 10 working days.
- A fix released as soon as it is ready, with a GitHub Security Advisory crediting you, unless you prefer to stay anonymous.

Please give us a reasonable time to release a fix before you disclose the issue publicly.

## Scope

In scope: the component and block source in this repository, the registry files it publishes, the agent skills, and the docs site at `https://someuiux.ventrarocket.vn`.

Out of scope: vulnerabilities in third-party dependencies (report those upstream; we will update once a fix is released), and findings that need a compromised device or browser.
