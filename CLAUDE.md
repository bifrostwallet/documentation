# Bifrost Wallet documentation

Public developer docs for [docs.bifrostwallet.com](https://docs.bifrostwallet.com). Each rule here is stated once, in the section named for its topic. Pages are Markdown in `docs/`. The menu is `NAV` in `src/site.ts`. The stylesheet is `src/styles/docs.css`, shared with docs.xrptoolkit.com.

## Build

Use the Node version in `.node-version`. It matches `.nvmrc` and `engines.node`. Invoke Yarn only as `./yarn`. Do not use Corepack or a global Yarn.

```bash
./yarn install --immutable
./yarn lint
./yarn typecheck
./yarn test
./yarn preview
```

The site is built by the TypeScript generator in `src/`, not a framework. `./yarn build` writes plain HTML and one content-hashed stylesheet to `build/`, with no JavaScript, and writes the response headers, cache rules and upload plan to `dist-node/` for `scripts/deploy-gcs.sh`. Headers are in `src/headers.ts`, cache rules in `src/cache.ts`. `./yarn test` builds, then checks the output. The build fails on a broken internal link or anchor, a page missing from `NAV`, a `NAV` entry without a page, malformed front matter, or raw HTML in a page (it would show as text; use Markdown). Every published address stays a page or an entry in `REDIRECTS` in `src/site.ts`; `test/site.test.ts` lists them. Published URLs use a trailing slash. `src/highlight.ts` is identical to the copy in docs.xrptoolkit.com; change both together.

## Docs style

Match the pages already in `docs/`.

- Every page starts with front matter: `title`, `description` (one sentence, shown under the title) and, when the menu needs a shorter label, `nav`. The body has no H1. Add a new page to `NAV` in `src/site.ts`.
- Second person, present tense, short paragraphs. Number a procedure. Compare options in a table. Unordered lists use `*`. Titles and menu labels use sentence case.
- **Bold** the constraint or the preferred path. Use `> [!NOTE]` or `> [!WARNING]` only for a limit a reader can miss; the build refuses `:::` admonitions.
- Fence code with a language tag: `javascript`, `typescript`, `json` or `bash`. It is highlighted at build time and shown as a caption. JavaScript and TypeScript samples use double quotes. Code blocks have no `title=`; the build refuses it. Put API names, chain ids, and fields in backticks.
- Use a typographic apostrophe (’), an ellipsis (…), an em dash (—), and × for dimensions, as the current pages do.
- Link other pages with an absolute path such as `/integrate/walletconnect/connect/#dapp-metadata`. External links are `https` URLs. Close a guide with a References list when it cites specs.
- The product name is Bifrost Wallet. Prefer WalletConnect. Web3 injection is the in-app browser and is EVM only. Integrators use their own Reown project ID.

## Lint

`./yarn lint` is `biome check`. `./yarn lint:fix` writes fixes. `biome.jsonc` is the config: recommended rules, two-space indent, line width 100, double quotes, semicolons, trailing commas, and LF. Biome covers JS, TS, and JSON, not Markdown. Shell and YAML are `./yarn lint:shell` and `./yarn lint:yaml`. Leave `noUnresolvedImports` off because Yarn PnP is not resolvable. Do not disable a rule to land a change.

Keep comments in JS and TS to a minimum, and fix the code instead of explaining it. Do not add a comment that repeats the code, narrates a change, or excuses a shortcut (`TODO`, "for now"): fix the shortcut, or list it as open work in the pull request. A rule the code must keep becomes code that fails when it is broken: a name, a type, a check, a test, or a lint rule. Do not write it in a document instead, and do not create `docs/adr/`. When you touch code that has a comment, remove the comment by fixing what it points at where that is a small change. A comment may stay when it is a tool directive, starts with "Backwards compatibility", or is about something outside the repository that code cannot express (another system's behaviour, a vendor bug). No gate enforces this; reviewers do (`docs/comments.md` in base-repository).

Do not add fixture runners (`*-fixtures.sh`) or sample files (`scripts/security/fixtures/`) for the gate scripts. A gate runs against this repository's own files.

## Pins

Keep the pins intact. Versions in `package.json` are exact. `engines.node`, `engines.yarn`, and `packageManager` (including its sha256) stay aligned with `.node-version`, `.nvmrc`, and the Yarn binary in `.yarn/releases`. Do not hand-edit `yarn.lock`, `.yarn/cache`, `.pnp.cjs`, `.pnp.loader.mjs`, `.yarn/yarn-binary-hash.txt`, or `package-attestations.json`.

Do not add dependencies. The generator's are `marked`, `typescript` and `@types/node`, beside `@biomejs/biome`. `enableScripts` stays false.

## GitHub Actions

Workflows run on `ubuntu-24.04`. Actions and images are pinned to a full SHA or digest. Pass untrusted `${{ }}` values through step `env:` and read them as quoted shell variables, never inside `run:`.

## Approval

These do not need approval: `git commit`, a non-force `git push` of the current feature branch, amending or fixing up an unpushed commit, `gh pr create`, and `gh pr edit`, `gh pr comment`, or a review-thread reply on the pull request this work opened.

These still need approval: pushing to or creating `main` or a release or tag ref, creating a tag, `git push --tags`, deleting a remote branch, amending or rewriting a pushed commit, writing git config, `sudo`, Docker or Kubernetes changes, a gcloud command that is not read-only, and any other mutating `gh` or `gh api` call. Branch protection on `main` blocks a direct push to `main`.
