import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { buildSite, pathFor } from "../src/build.js";
import { contentSecurityPolicy } from "../src/headers.js";
import { highlight } from "../src/highlight.js";
import { parseFrontMatter, renderMarkdown } from "../src/markdown.js";
import { NAV, REDIRECTS } from "../src/site.js";

const ROOT = process.cwd();
const OUT = join(ROOT, "build");
const result = buildSite(ROOT);

const PUBLISHED = [
  "/",
  "/integrate/walletconnect/",
  "/integrate/walletconnect/connect/",
  "/integrate/walletconnect/evm-blockchains/",
  "/integrate/walletconnect/utxo-blockchains/",
  "/integrate/walletconnect/xrp-ledger/",
  "/integrate/web3-injection/",
  "/integrate/web3-injection/getting-started/",
  "/integrate/web3-injection/methods/",
  "/integrate/web3-injection/events/",
  "/integrate/web3-injection/chains/",
  "/list/",
  "/list/ftso-provider/",
  "/list/consuming-assets/",
];

test("every published address is still a page or a redirect", () => {
  for (const path of PUBLISHED) {
    const target = REDIRECTS[path.replace(/\/$/, "")];
    assert.ok(result.pages.has(path) || target !== undefined, `${path} is gone`);
    if (target !== undefined) {
      assert.ok(result.pages.has(target), `${path} redirects to ${target}, which has no page`);
    }
    const file = path === "/" ? "index.html" : join(path, "index.html");
    assert.ok(existsSync(join(OUT, file)), `${file} missing`);
  }
});

test("every page in the navigation is built", () => {
  for (const path of NAV.flatMap((group) => group.pages)) {
    const file = path === "/" ? "index.html" : join(path, "index.html");
    assert.ok(existsSync(join(OUT, file)), `${file} missing`);
  }
});

test("pages carry no scripts and no inline styles", () => {
  const html = readdirSync(OUT, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map((file) => readFileSync(join(OUT, file), "utf8"));
  assert.ok(html.length >= PUBLISHED.length);
  for (const page of html) {
    assert.doesNotMatch(page, /<script/i);
    assert.doesNotMatch(page, /\sstyle=/i);
    assert.doesNotMatch(page, /\son[a-z]+=/i);
  }
});

test("the policy allows no scripts, no inline styles and no connections", () => {
  const policy = contentSecurityPolicy();
  assert.match(policy, /default-src 'none'/);
  assert.match(policy, /script-src 'none'/);
  assert.match(policy, /style-src 'self'(;|$)/);
  assert.match(policy, /connect-src 'none'/);
  assert.doesNotMatch(policy, /unsafe-inline/);
});

test("the stylesheet is named after its content", () => {
  assert.match(result.stylesheet, /^\/assets\/docs\.[0-9a-f]{12}\.css$/);
  assert.ok(existsSync(join(OUT, result.stylesheet)));
});

test("doc paths map to clean URLs", () => {
  assert.equal(pathFor("/d", "/d/index.md"), "/");
  assert.equal(pathFor("/d", "/d/list/index.md"), "/list/");
  assert.equal(pathFor("/d", "/d/list/ftso-provider.md"), "/list/ftso-provider/");
});

test("raw HTML in Markdown is escaped", () => {
  const tag = ["<", "script>"].join("");
  const { html } = renderMarkdown(`Hello ${tag}x\n`);
  assert.doesNotMatch(html, /<script/);
});

test("callouts, headings and external links render", () => {
  const { html, headings, links } = renderMarkdown(
    "## First\n\n> [!NOTE]\n> Hi\n\n## First\n\n[x](https://example.com)\n",
  );
  assert.deepEqual(
    headings.map((heading) => heading.id),
    ["first", "first-2"],
  );
  assert.match(html, /class="callout callout-note"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.deepEqual(links, ["https://example.com"]);
});

test("front matter is strict and the title comes from it", () => {
  assert.throws(() => parseFrontMatter("no front matter", "x.md"));
  assert.throws(() => parseFrontMatter("---\ntitle: A\n---\n", "x.md"));
  assert.throws(() => parseFrontMatter("---\ntitle: A\ndescription: B\nslug: /\n---\n", "x.md"));
  assert.throws(() => parseFrontMatter("---\ntitle: A\ndescription: B\n---\n# A\n", "x.md"));
  assert.throws(() =>
    parseFrontMatter("---\ntitle: A\ndescription: B\n---\n:::info\nx\n:::\n", "x.md"),
  );
  assert.throws(() =>
    parseFrontMatter('---\ntitle: A\ndescription: B\n---\n```js title="a.js"\nx\n```\n', "x.md"),
  );
  assert.throws(() =>
    parseFrontMatter(
      "---\ntitle: A\ndescription: B\n---\n<table><tr><td>x</td></tr></table>\n",
      "x.md",
    ),
  );
  parseFrontMatter(
    "---\ntitle: A\ndescription: B\n---\nUse `<table>` and <https://a.b>.\n```html\n<b>x</b>\n```\n",
    "x.md",
  );
  const { meta } = parseFrontMatter("---\ntitle: A\nnav: B\ndescription: C\n---\nbody", "x.md");
  assert.equal(meta.nav, "B");
});

test("JavaScript is highlighted with classes and escaped", () => {
  const html = highlight('const a = "<b>"; // note\nsend(1, true);', "javascript");
  assert.match(html, /<span class="tok-keyword">const<\/span>/);
  assert.match(html, /<span class="tok-string">&quot;&lt;b&gt;&quot;<\/span>/);
  assert.match(html, /<span class="tok-comment">\/\/ note<\/span>/);
  assert.match(html, /<span class="tok-function">send<\/span>/);
  assert.match(html, /<span class="tok-number">1<\/span>/);
  assert.match(html, /<span class="tok-literal">true<\/span>/);
  assert.doesNotMatch(html, /<b>/);
});

test("JSON keys, shell flags and unknown languages", () => {
  assert.match(highlight('{"a": 1}', "json"), /<span class="tok-property">&quot;a&quot;<\/span>/);
  const shell = highlight("./yarn add --exact pkg # pin", "sh");
  assert.match(shell, /<span class="tok-flag">--exact<\/span>/);
  assert.match(shell, /<span class="tok-comment"># pin<\/span>/);
  assert.equal(highlight("<x>", "text"), "&lt;x&gt;");
});

test("highlighting keeps the code text exactly", () => {
  for (const page of result.pages.values()) {
    for (const match of page.html.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)) {
      assert.doesNotMatch(match[1] ?? "", /<(?!\/?span)/, `${page.path}: unescaped markup in code`);
    }
  }
});

test("provider listing pages describe signature version 2", () => {
  const consuming = readFileSync(join(ROOT, "docs/list/consuming-assets.md"), "utf8");
  const provider = readFileSync(join(ROOT, "docs/list/ftso-provider.md"), "utf8");
  const rule = /`"2"` when the signature entry’s `version` is `2`, otherwise `"1"`/;
  for (const page of [consuming, provider]) {
    assert.match(page, rule);
    assert.match(page, /`signedAt`/);
    assert.match(page, /`nonce`/);
    assert.match(page, /`sealedHash`/);
    assert.match(page, /`getProviderListingVerification`/);
  }
  assert.match(
    consuming,
    /`EIP712_DOMAIN_SALT` and `PROVIDER_LISTING_PRIMARY_TYPE` are exported from `@bifrostwallet\/assets`/,
  );
  assert.doesNotMatch(consuming, /building the typed data themselves/);
});
