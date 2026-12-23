import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { CONTENT_HASHED, uploadPlan } from "./cache.js";
import { SPECULATION_RULES_FILE, securityHeaders, speculationRules } from "./headers.js";
import {
  type PageInfo,
  renderNotFound,
  renderPage,
  renderRedirect,
  type Stylesheet,
} from "./layout.js";
import { parseFrontMatter, type RenderedPage, renderMarkdown } from "./markdown.js";
import { NAV, REDIRECTS, SITE_URL } from "./site.js";

export interface BuiltPage extends PageInfo, RenderedPage {
  readonly file: string;
}

export interface BuildResult {
  readonly pages: ReadonlyMap<string, BuiltPage>;
  readonly stylesheet: Stylesheet;
}

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      return markdownFiles(full);
    }
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

export function pathFor(contentDir: string, file: string): string {
  const parts = relative(contentDir, file).split(sep);
  const last = parts.pop()?.replace(/\.md$/, "");
  if (last !== undefined && last !== "index") {
    parts.push(last);
  }
  return parts.length === 0 ? "/" : `/${parts.join("/")}/`;
}

export function readPages(contentDir: string): Map<string, BuiltPage> {
  const pages = new Map<string, BuiltPage>();
  for (const file of markdownFiles(contentDir).sort()) {
    const path = pathFor(contentDir, file);
    const { meta, body } = parseFrontMatter(readFileSync(file, "utf8"), file);
    pages.set(path, { path, meta, file, ...renderMarkdown(body) });
  }
  return pages;
}

export function checkLinks(pages: ReadonlyMap<string, BuiltPage>, publicDir: string): string[] {
  const problems: string[] = [];
  for (const page of pages.values()) {
    for (const href of page.links) {
      if (/^(https?:|mailto:)/.test(href)) {
        if (href.startsWith("http:")) {
          problems.push(`${page.file}: use https for ${href}`);
        }
        continue;
      }
      const [pathPart = "", fragment] = href.split("#");
      const target = pathPart === "" ? page.path : pathPart;
      if (!target.startsWith("/")) {
        problems.push(`${page.file}: use an absolute path for ${href}`);
        continue;
      }
      const linked = pages.get(target);
      if (linked === undefined) {
        if (!existsSync(join(publicDir, target))) {
          problems.push(`${page.file}: no page or file at ${href}`);
        }
        continue;
      }
      if (fragment !== undefined && !linked.html.includes(` id="${fragment}"`)) {
        problems.push(`${page.file}: ${target} has no heading #${fragment}`);
      }
    }
  }
  return problems;
}

export function checkNavigation(pages: ReadonlyMap<string, BuiltPage>): string[] {
  const problems: string[] = [];
  const listed = NAV.flatMap((group) => group.pages);
  const seen = new Set<string>();
  for (const path of listed) {
    if (seen.has(path)) {
      problems.push(`navigation lists ${path} twice`);
    }
    seen.add(path);
    if (!pages.has(path)) {
      problems.push(`navigation lists ${path}, which has no page`);
    }
  }
  for (const path of pages.keys()) {
    if (!seen.has(path)) {
      problems.push(`${path} is missing from the navigation in src/site.ts`);
    }
  }
  return problems;
}

function write(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function sitemap(pages: ReadonlyMap<string, BuiltPage>): string {
  const urls = NAV.flatMap((group) => group.pages)
    .filter((path) => pages.has(path))
    .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildSite(root: string): BuildResult {
  const contentDir = join(root, "docs");
  const publicDir = join(root, "static");
  const outDir = join(root, "build");

  const pages = readPages(contentDir);
  const problems = [...checkNavigation(pages), ...checkLinks(pages, publicDir)];
  for (const [from, to] of Object.entries(REDIRECTS)) {
    if (!pages.has(to)) {
      problems.push(`redirect ${from} points to ${to}, which has no page`);
    }
    if (pages.has(`${from}/`)) {
      problems.push(`redirect ${from} would hide the page ${from}/`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`The documentation has problems:\n  ${problems.join("\n  ")}`);
  }

  rmSync(outDir, { recursive: true, force: true });
  cpSync(publicDir, outDir, { recursive: true });

  const css = readFileSync(join(root, "src", "styles", "docs.css"), "utf8");
  const digest = createHash("sha256").update(css).digest();
  const stylesheet: Stylesheet = {
    href: `/assets/docs.${digest.toString("hex").slice(0, 12)}.css`,
    integrity: `sha256-${digest.toString("base64")}`,
  };
  write(join(outDir, stylesheet.href), css);

  for (const page of pages.values()) {
    const file = page.path === "/" ? "index.html" : join(page.path, "index.html");
    write(join(outDir, file), renderPage({ page, html: page.html, pages, stylesheet }));
  }
  write(join(outDir, "404.html"), renderNotFound(stylesheet, pages));
  for (const [from, to] of Object.entries(REDIRECTS)) {
    write(join(outDir, from, "index.html"), renderRedirect(to));
  }
  write(join(outDir, "sitemap.xml"), sitemap(pages));
  write(
    join(outDir, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  );
  write(join(outDir, SPECULATION_RULES_FILE), speculationRules());
  writeDeployFiles(join(root, "dist-node"), outDir);
  return { pages, stylesheet };
}

function builtFiles(outDir: string): string[] {
  return readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}

function writeDeployFiles(dir: string, outDir: string): void {
  const headers = securityHeaders();
  write(join(dir, "security-headers.json"), `${JSON.stringify(headers, null, 2)}\n`);
  write(
    join(dir, "response-headers.txt"),
    Object.entries(headers)
      .map(([name, value]) => `${name}: ${value}\n`)
      .join(""),
  );
  write(join(dir, "upload-plan.tsv"), uploadPlan(builtFiles(outDir)));
  write(join(dir, "kept-on-deploy.txt"), `${CONTENT_HASHED.source}\n`);
}
