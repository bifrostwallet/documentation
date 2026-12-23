import { getAppButton, getAppDialog } from "./get-app.js";
import { escapeHtml } from "./html.js";
import type { FrontMatter } from "./markdown.js";
import {
  APP_STORE_URL,
  GITHUB_URL,
  LEGAL_LINKS,
  NAV,
  PLAY_STORE_URL,
  SITE_NAME,
  SITE_URL,
  SOCIAL_LINKS,
  SUPPORT_URL,
  WEBSITE_URL,
} from "./site.js";

export interface Stylesheet {
  readonly href: string;
  readonly integrity: string;
}

export interface PageInfo {
  readonly path: string;
  readonly meta: FrontMatter;
}

export interface LayoutInput {
  readonly page: PageInfo;
  readonly html: string;
  readonly pages: ReadonlyMap<string, PageInfo>;
  readonly stylesheet: Stylesheet;
}

function navTitle(info: PageInfo): string {
  return info.meta.nav ?? info.meta.title;
}

function sidebar(current: string, pages: ReadonlyMap<string, PageInfo>): string {
  return NAV.map((group) => {
    const items = group.pages
      .map((path) => {
        const info = pages.get(path);
        if (info === undefined) {
          throw new Error(`navigation lists ${path}, which has no page`);
        }
        const currentAttr = path === current ? ' aria-current="page"' : "";
        return `<li><a href="${path}"${currentAttr}>${escapeHtml(navTitle(info))}</a></li>`;
      })
      .join("");
    return `<div class="nav-group"><p class="nav-title">${escapeHtml(group.title)}</p><ul>${items}</ul></div>`;
  }).join("");
}

function pager(current: string, pages: ReadonlyMap<string, PageInfo>): string {
  const all = NAV.flatMap((group) => group.pages);
  const index = all.indexOf(current);
  const link = (path: string | undefined, label: string, className: string) => {
    const info = path === undefined ? undefined : pages.get(path);
    if (path === undefined || info === undefined) {
      return "<span></span>";
    }
    return `<a class="${className}" href="${path}"><span class="pager-label">${label}</span><span class="pager-title">${escapeHtml(navTitle(info))}</span></a>`;
  };
  const previous = index > 0 ? all[index - 1] : undefined;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : undefined;
  return `<nav class="pager" aria-label="Previous and next page">${link(previous, "Previous", "pager-previous")}${link(next, "Next", "pager-next")}</nav>`;
}

function external(href: string, label: string): string {
  return `<li><a href="${escapeHtml(href)}" target="_blank" rel="noopener">${label}</a></li>`;
}

function legalLinks(): string {
  return LEGAL_LINKS.map(
    ({ href, text }) =>
      `<a class="footer-legal-link" href="${escapeHtml(href)}" target="_blank" rel="noopener">${text}</a>`,
  ).join("");
}

function socialLinks(): string {
  return SOCIAL_LINKS.map(
    ({ href, label, viewBox, icon }) =>
      `<li><a class="footer-social" href="${escapeHtml(href)}" target="_blank" rel="noopener"><svg viewBox="${viewBox}" role="img" aria-label="${label}"><path fill="currentColor" fill-rule="evenodd" d="${icon}"/></svg></a></li>`,
  ).join("");
}

function footer(): string {
  return `<footer class="footer"><div class="footer-inner">
<div class="footer-top">
<div><p class="statement">Bifrost Wallet<span class="statement-soft">for developers.</span></p>
<p class="pitch">Connect your dapp with WalletConnect or in the in-app browser, and list your assets in the wallet.</p>
${getAppButton("large")}</div>
<nav aria-label="Footer" class="footer-index">
<div class="footer-column"><p class="footer-title">Developers</p><ul>
<li><a href="/integrate/walletconnect/">WalletConnect</a></li>
<li><a href="/integrate/web3-injection/">In-app browser</a></li>
<li><a href="/list/">List an asset</a></li>
${external(GITHUB_URL, "GitHub")}</ul></div>
<div class="footer-column"><p class="footer-title">Bifrost Wallet</p><ul>
${external(WEBSITE_URL, "Website")}
${external(`${WEBSITE_URL}/security/`, "Security")}
${external(SUPPORT_URL, "Support")}</ul></div>
<div class="footer-column"><p class="footer-title">Get the app</p><ul>
${external(APP_STORE_URL, "App Store")}
${external(PLAY_STORE_URL, "Google Play")}</ul></div>
</nav></div>
<div class="footer-bar"><p class="footer-legal"><span>© ${new Date().getFullYear()} Bifrost Software Ltd</span>${legalLinks()}</p>
<ul class="footer-socials">${socialLinks()}</ul></div>
</div></footer>`;
}

function head(
  title: string,
  description: string,
  canonical: string,
  stylesheet: Stylesheet,
  extra = "",
) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(canonical)}">
<meta name="theme-color" content="#030214">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(canonical)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE_URL}/img/logo.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">
<link rel="icon" type="image/svg+xml" href="/img/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/inter/inter-latin-normal-400-700-variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${stylesheet.href}" integrity="${stylesheet.integrity}">
${extra}</head>`;
}

function header(): string {
  return `<header class="header">
<a class="brand" href="/"><img class="brand-logo" src="/img/logo.svg" alt="Bifrost Wallet" width="168" height="32"><span class="docs-tag">Docs</span></a>
<div class="header-tools">
<a class="header-link" href="${SUPPORT_URL}" target="_blank" rel="noopener">Support</a>
${getAppButton("small")}
</div>
</header>`;
}

function frame(current: string, pages: ReadonlyMap<string, PageInfo>, main: string): string {
  const nav = sidebar(current, pages);
  return `<body>
<a class="skip" href="#content">Skip to content</a>
<div class="shell">
${header()}
<details class="mobile-nav"><summary>Browse the docs</summary><nav aria-label="Documentation">${nav}</nav></details>
<div class="layout">
<aside class="sidebar"><nav aria-label="Documentation">${nav}</nav></aside>
<main id="content" class="content">
${main}
</main>
</div>
${footer()}
</div>
${getAppDialog()}
</body>
</html>
`;
}

export function renderPage(input: LayoutInput): string {
  const { page, html, pages, stylesheet } = input;
  const title = page.path === "/" ? SITE_NAME : `${page.meta.title} · ${SITE_NAME}`;
  const main = `<article>
<header class="page-head">
<h1>${escapeHtml(page.meta.title)}</h1>
<p class="lede">${escapeHtml(page.meta.description)}</p>
</header>
<div class="prose">
${html}
</div>
</article>
${pager(page.path, pages)}`;
  return `${head(title, page.meta.description, `${SITE_URL}${page.path}`, stylesheet)}\n${frame(page.path, pages, main)}`;
}

export function renderNotFound(
  stylesheet: Stylesheet,
  pages: ReadonlyMap<string, PageInfo>,
): string {
  const main = `<article><header class="page-head"><h1>Page not found</h1>
<p class="lede">This page does not exist, or it has moved.</p></header>
<div class="prose"><p><a href="/">Go to the quickstart</a>, or pick a page from the menu.</p></div></article>`;
  return `${head(`Page not found · ${SITE_NAME}`, "This page does not exist.", `${SITE_URL}/404.html`, stylesheet, '<meta name="robots" content="noindex">\n')}\n${frame("", pages, main)}`;
}

export function renderRedirect(target: string): string {
  const url = `${SITE_URL}${target}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${escapeHtml(url)}">
<meta http-equiv="refresh" content="0; url=${escapeHtml(target)}">
</head>
<body><p>This page moved to <a href="${escapeHtml(target)}">${escapeHtml(url)}</a>.</p></body>
</html>
`;
}
