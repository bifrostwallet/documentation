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

The Bifrost Wallet design language (bifrostwallet.com-v3, ADR 0010), from the same stylesheet as docs.xrptoolkit.com: `src/styles/docs.css`. Inter is self-hosted from `static/fonts/`. The stylesheet is named after its content (`/assets/docs.<hash>.css`), so it can be cached for a year.

## Requirements

- Node **24.22.3** (see `.node-version`)
- Yarn **4.18.1** via the committed `./yarn` launcher (do **not** use Corepack or a global Yarn)

## Commands

| Command | What it does |
| --- | --- |
| `./yarn install --immutable` | Install exactly what `yarn.lock` pins |
| `./yarn build` | Build the site into `build/`, and the response headers into `dist-node/security-headers.json` |
| `./yarn preview` | Build, then serve `build/` on http://localhost:4173 with the production security headers |
| `./yarn test` | Build, then check it: every published address, no scripts or inline styles, highlighting, Markdown |
| `./yarn typecheck` | Typecheck |
| `./yarn lint` / `./yarn lint:fix` | Biome |
| `./yarn security:check` | Node pin, Yarn binary hash, dependency pins |

## Hosting

Cloud Build (`cloudbuild.yaml`) installs, runs `./yarn test` and syncs `build/` to the site bucket behind the load balancer.

The backend bucket's response headers can be tightened to match `dist-node/security-headers.json`. The site no longer needs any script, nor `style-src-attr 'unsafe-inline'` (Docusaurus needed that for highlighted code). The current, looser policy still works.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

### Repository rules checked in CI

- **Runtime lanes:** every `tsconfig*.json` declares one module lane. Node services, CLIs, scripts and tests use `module` and `moduleResolution` `NodeNext` (`tsc` emits to `dist`, `node` runs it). UI that a bundler emits (Vite, Expo/Metro) uses `module` `Preserve` with `moduleResolution` `Bundler`. Any other pair, such as `ESNext` with `Bundler`, is refused: it type-checks imports Node cannot resolve at run time. A config that sets neither key must extend a local `tsconfig*.json` that the check also scans (not a package config, not `./node_modules/...`). Checked by `scripts/security/verify-tsconfig-lanes.sh`.
- **Version tags:** a workflow that runs on tags filters them as `x.y.z` only (`'[0-9]+.[0-9]+.[0-9]+'`) and never runs for every tag. A tag or ref reaches a `run` script through step `env` and is read as a quoted shell variable, never as a `${{ }}` expression inside `run`: a tag name is attacker-controlled text, and Actions expands `${{ }}` before the shell starts. Multi-line commands use `run: |`, because a plain or quoted `run:` value that continues onto another line is folded into one command. Checked by `scripts/security/verify-version-tags.sh`. CI and the pre-commit hook run it when a file under `.github/` or the check itself changes. `scripts/security/security-checks.sh` runs it on every tag or release run; this repository has no workflow that runs on tags or releases today, so that applies once one is added.
- **Build origin:** `package-attestations.json` records the source repository of every package that publishes provenance. The required **Supply chain** check verifies registry signatures and build attestations on every pull request and fails with a DO NOT MERGE message. Checked by `scripts/security/verify-attestations.sh` in `.github/workflows/supply-chain.yml`.
- **Committed archives:** nobody reviews a zip, so a commit can swap an archive in `.yarn/cache` together with its `yarn.lock` checksum. The required **Supply chain** check compares every committed archive with what the registry serves on every pull request and fails with a DO NOT MERGE message. Local installs run the same check. Checked by `./yarn install --immutable --check-cache` in `.github/workflows/supply-chain.yml`.

## License

[MIT](LICENSE) © Bifrost Software Ltd
