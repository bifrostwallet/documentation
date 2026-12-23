# Bifrost Wallet documentation

Developer documentation for [docs.bifrostwallet.com](https://docs.bifrostwallet.com): integrate with Bifrost Wallet and list curated assets.

## How it is built

A small static site generator in TypeScript, the same one as docs.xrptoolkit.com, with one dependency: [`marked`](https://marked.js.org) for Markdown. The output is plain HTML and one stylesheet, with **no JavaScript**. The Content-Security-Policy therefore allows no scripts, no inline styles and no connections.

- Pages are Markdown in `docs/`. `docs/list/ftso-provider.md` becomes `/list/ftso-provider/`, and `docs/list/index.md` becomes `/list/`.
- The menu lives in `src/site.ts`. Every page must be listed there exactly once.
- Code is highlighted at build time by `src/highlight.ts`, for JavaScript, TypeScript, JSON and shell. It marks tokens with classes; the stylesheet colours them. It is the same file as in docs.xrptoolkit.com; keep the two identical.
- The build fails on:
  - a broken internal link or heading anchor
  - a page missing from the menu
  - a menu entry without a page
  - malformed front matter
- Raw HTML in Markdown is escaped, never passed through.

## Writing a page

```markdown
---
title: Data provider
nav: Data provider
description: One sentence. Shown under the title and as the meta description.
---

Text starts here. The title comes from front matter, so there is no "# " heading.

## A section

> [!NOTE]
> Callouts use GitHub's alert syntax: NOTE, TIP or WARNING.
```

- **Links between pages** are absolute paths, such as `/integrate/walletconnect/connect/#dapp-metadata`.
- **Code blocks** name their language (`javascript`, `typescript`, `json`, `bash`). It is shown as a small caption; there are no file-name titles.
- **Addresses are public.** Wallet registries and dapp developers link to these pages, so a page keeps its address when it moves in the menu. If a page must move, add its old address to `REDIRECTS` in `src/site.ts`. `test/site.test.ts` lists every published address.

## Design

The Bifrost Wallet design language (bifrostwallet.com-v3, ADR 0010), from the same stylesheet as docs.xrptoolkit.com: `src/styles/docs.css`. Inter is self-hosted from `static/fonts/inter/`. The stylesheet is named after its content (`/assets/docs.<hash>.css`), so it can be cached for a year.

## Requirements

- Node **24.24.0** (see `.node-version`)
- Yarn **4.18.1** via the committed `./yarn` launcher (do **not** use Corepack or a global Yarn)

## Commands

| Command | What it does |
| --- | --- |
| `./yarn install --immutable` | Install exactly what `yarn.lock` pins |
| `./yarn build` | Build the site into `build/`, and the deploy files (response headers, upload plan) into `dist-node/` |
| `./yarn preview` | Build, then serve `build/` on http://localhost:4173 with the production headers and cache rules |
| `./yarn test` | Build, then check it: every published address, no scripts or inline styles, highlighting, Markdown |
| `./yarn typecheck` | Typecheck |
| `./yarn lint` / `./yarn lint:fix` | Biome |
| `./yarn security:check` | Node pin, Yarn binary hash, dependency pins |

## Hosting

Cloud Build (`cloudbuild.yaml`) installs, runs `./yarn test` and runs `scripts/deploy-gcs.sh`, the same deploy as bifrostwallet.com-v3:

- **Upload order.** The content-hashed stylesheet goes first and pages go last, so a page never points at a file that is not there yet. Files the build no longer has are removed afterwards, except old hashed stylesheets, which pages still in a cache may use.
- **Cache-Control per file**, from `src/cache.ts` and written to `dist-node/upload-plan.tsv`: a year and `immutable` for `/assets/docs.<hash>.css`, `max-age=0, s-maxage=86400, must-revalidate` for pages, 60 seconds for the not-found page, five minutes for `sitemap.xml`, `robots.txt` and `speculation-rules.json`, and a week for fonts and images. A file whose bytes did not change keeps its upload but gets its metadata corrected.
- **Backend bucket.** Every deploy sets the response headers from `dist-node/response-headers.txt`, Cloud CDN with `USE_ORIGIN_HEADERS`, and automatic compression, then clears only this host's CDN cache. The URL map is shared (`towo-io`), so the deploy never edits it.
- **Integrity.** Every page names the SHA-256 hash of the stylesheet, so a browser refuses a copy that was changed or corrupted on the way.
- **Fetching ahead.** The `Speculation-Rules` header names `/speculation-rules.json`: same-site links are prefetched on hover and prerendered on press.

Set `_DEPLOY_BUCKET`, `_BACKEND_BUCKET`, `_URL_MAP` and `_LOGS_BUCKET` on the trigger. Its service account needs to write the bucket, update the backend bucket and invalidate the URL map's cache.

### Font

`static/fonts/inter/inter-latin-normal-400-700-variable.woff2` is bifrostwallet.com-v3's English-only Inter, weights 400–700, byte for byte. `./yarn test` fails when a page shows a character the file lacks (`test/inter-coverage.json`, copied from v3's `tools/fonts/coverage.json`). Use another character, or rebuild the font in v3 and copy both files. `≥` is drawn by the system font, as it was before.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

### Repository rules checked in CI

- **Runtime lanes:** every `tsconfig*.json` declares one module lane. Node services, CLIs, scripts and tests use `module` and `moduleResolution` `NodeNext` (`tsc` emits to `dist`, `node` runs it). UI that a bundler emits (Vite, Expo/Metro) uses `module` `Preserve` with `moduleResolution` `Bundler`. Any other pair, such as `ESNext` with `Bundler`, is refused: it type-checks imports Node cannot resolve at run time. A config that sets neither key must extend a local `tsconfig*.json` that the check also scans (not a package config, not `./node_modules/...`). Checked by `scripts/security/verify-tsconfig-lanes.sh`.
- **Version tags:** a workflow that runs on tags filters them as `x.y.z` only (`'[0-9]+.[0-9]+.[0-9]+'`) and never runs for every tag. A tag or ref reaches a `run` script through step `env` and is read as a quoted shell variable, never as a `${{ }}` expression inside `run`: a tag name is attacker-controlled text, and Actions expands `${{ }}` before the shell starts. Multi-line commands use `run: |`, because a plain or quoted `run:` value that continues onto another line is folded into one command. Checked by `scripts/security/verify-version-tags.sh`. CI and the pre-commit hook run it when a file under `.github/` or the check itself changes. `scripts/security/security-checks.sh` runs it on every tag or release run; this repository has no workflow that runs on tags or releases today, so that applies once one is added.
- **Build origin:** `package-attestations.json` records the source repository of every package that publishes provenance. The required **Supply chain** check verifies registry signatures and build attestations on every pull request and fails with a DO NOT MERGE message. Checked by `scripts/security/verify-attestations.sh` in `.github/workflows/supply-chain.yml`.
- **Committed archives:** nobody reviews a zip, so a commit can swap an archive in `.yarn/cache` together with its `yarn.lock` checksum. The required **Supply chain** check compares every committed archive with what the registry serves on every pull request and fails with a DO NOT MERGE message. Local installs run the same check. Checked by `./yarn install --immutable --check-cache` in `.github/workflows/supply-chain.yml`.

## License

[MIT](LICENSE) © Bifrost Software Ltd
