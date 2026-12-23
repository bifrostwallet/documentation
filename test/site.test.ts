import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { buildSite, pathFor } from "../src/build.js";
import { CACHE_RULES, cacheRuleFor } from "../src/cache.js";
import { contentSecurityPolicy, SPECULATION_RULES_FILE, securityHeaders } from "../src/headers.js";
import { highlight } from "../src/highlight.js";
import { parseFrontMatter, renderMarkdown } from "../src/markdown.js";
import { GET_APP_URL, LEGAL_LINKS, NAV, REDIRECTS, SOCIAL_LINKS } from "../src/site.js";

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

test("every page links the legal pages and the social accounts in its footer", () => {
  for (const path of result.pages.keys()) {
    const page = readFileSync(join(OUT, path, "index.html"), "utf8");
    const footer = page.slice(page.indexOf('<footer class="footer">'));
    for (const { href } of [...LEGAL_LINKS, ...SOCIAL_LINKS]) {
      assert.ok(footer.includes(`href="${href}"`), `${path} footer lacks ${href}`);
    }
  }
});

test("every page opens the download popup from its buttons", () => {
  for (const path of result.pages.keys()) {
    const page = readFileSync(join(OUT, path, "index.html"), "utf8");
    assert.equal(page.match(/<div id="get-app" class="get-app" popover="auto">/g)?.length, 1);
    assert.equal(page.match(/get-app-open" popovertarget="get-app"/g)?.length, 2);
    assert.equal(page.match(new RegExp(`get-app-link" href="${GET_APP_URL}"`, "g"))?.length, 2);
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

test("every stylesheet tag carries the hash of the built file", () => {
  let checked = 0;
  for (const file of readdirSync(OUT, { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".html")) {
      continue;
    }
    for (const [tag] of readFileSync(join(OUT, file), "utf8").matchAll(
      /<link rel="stylesheet"[^>]*>/g,
    )) {
      const href = /href="([^"]+)"/.exec(tag)?.[1] ?? "";
      const digest = createHash("sha256")
        .update(readFileSync(join(OUT, href)))
        .digest("base64");
      assert.ok(tag.includes(` integrity="sha256-${digest}"`), `${file}: ${tag}`);
      checked += 1;
    }
  }
  assert.equal(checked, result.pages.size + 1);
});

test("the stylesheet is named after its content", () => {
  assert.match(result.stylesheet.href, /^\/assets\/docs\.[0-9a-f]{12}\.css$/);
  assert.ok(existsSync(join(OUT, result.stylesheet.href)));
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

const SYSTEM_FONT_CHARACTERS = new Set(["≥"]);

function htmlFiles(): string[] {
  return readdirSync(OUT, { recursive: true, encoding: "utf8" }).filter((file) =>
    file.endsWith(".html"),
  );
}

function shownText(page: string): string {
  return page
    .replace(/<head>[\s\S]*?<\/head>/, "")
    .replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&[a-z]+;/g, " ");
}

test("Inter covers every character the pages show in it", () => {
  const coverage: { file: string; sha256: string; codePoints: number[] } = JSON.parse(
    readFileSync(join(ROOT, "test", "inter-coverage.json"), "utf8"),
  );
  const font = readFileSync(join(OUT, coverage.file));
  assert.equal(createHash("sha256").update(font).digest("hex"), coverage.sha256);
  const covered = new Set(coverage.codePoints);
  const missing = new Map<string, string>();
  for (const file of htmlFiles()) {
    for (const character of shownText(readFileSync(join(OUT, file), "utf8"))) {
      const point = character.codePointAt(0) ?? 0;
      if (point > 0x20 && !covered.has(point) && !SYSTEM_FONT_CHARACTERS.has(character)) {
        missing.set(character, file);
      }
    }
  }
  assert.deepEqual([...missing], [], "characters Inter lacks: use another, or a new font build");
});

test("every built file has one cache rule and the plan uploads pages last", () => {
  const plan = readFileSync(join(ROOT, "dist-node", "upload-plan.tsv"), "utf8")
    .trimEnd()
    .split("\n")
    .map((line) => line.split("\t"));
  const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  );
  assert.equal(plan.length, files.length);
  assert.equal(new Set(plan.map(([file]) => file)).size, plan.length);
  const cacheOf = new Map(plan.map(([file, cacheControl]) => [file, cacheControl]));
  assert.equal(cacheOf.get(result.stylesheet.href.slice(1)), "public, max-age=31536000, immutable");
  assert.equal(cacheOf.get("index.html"), "public, max-age=0, s-maxage=86400, must-revalidate");
  assert.equal(cacheOf.get("404.html"), "public, max-age=60");
  assert.equal(cacheOf.get("img/logo.svg"), "public, max-age=604800");
  assert.notEqual(cacheRuleFor("assets/logo.svg"), CACHE_RULES[0]);
  const firstPage = plan.findIndex(([file]) => file?.endsWith(".html"));
  assert.ok(plan.slice(firstPage).every(([file]) => file?.endsWith(".html")));
  assert.ok(plan.slice(0, firstPage).some(([file]) => file?.startsWith("assets/")));
  assert.deepEqual(
    plan.find(([file]) => file === SPECULATION_RULES_FILE)?.[2],
    "application/speculationrules+json",
  );
});

test("pages are fetched ahead by the speculation rules the headers name", () => {
  const rules = JSON.parse(readFileSync(join(OUT, SPECULATION_RULES_FILE), "utf8"));
  assert.equal(rules.prefetch[0].eagerness, "moderate");
  assert.equal(rules.prerender[0].eagerness, "conservative");
  assert.equal(securityHeaders()["Speculation-Rules"], `"/${SPECULATION_RULES_FILE}"`);
});

test("HTTPS-only headers stay off the local preview", () => {
  assert.match(contentSecurityPolicy(), /upgrade-insecure-requests$/);
  assert.doesNotMatch(contentSecurityPolicy(false), /upgrade-insecure-requests/);
  assert.ok("Strict-Transport-Security" in securityHeaders());
  assert.ok(!("Strict-Transport-Security" in securityHeaders(false)));
  assert.match(securityHeaders()["Permissions-Policy"] ?? "", /^accelerometer=\(\), /);
});
