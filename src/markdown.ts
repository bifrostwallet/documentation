import { Marked, type Tokens } from "marked";
import { highlight } from "./highlight.js";
import { escapeHtml } from "./html.js";

export interface FrontMatter {
  readonly title: string;
  readonly nav?: string;
  readonly description: string;
}

export interface Heading {
  readonly id: string;
  readonly text: string;
}

export interface RenderedPage {
  readonly html: string;
  readonly headings: readonly Heading[];
  readonly links: readonly string[];
}

export function parseFrontMatter(
  source: string,
  file: string,
): { meta: FrontMatter; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (match === null || match[1] === undefined) {
    throw new Error(`${file}: missing front matter`);
  }
  const fields = new Map<string, string>();
  for (const line of match[1].split("\n")) {
    const field = /^([a-z]+):\s*(.*)$/.exec(line);
    if (field === null || field[1] === undefined || field[2] === undefined) {
      throw new Error(`${file}: cannot read front matter line "${line}"`);
    }
    fields.set(field[1], field[2].trim());
  }
  const known = new Set(["title", "nav", "description"]);
  for (const key of fields.keys()) {
    if (!known.has(key)) {
      throw new Error(`${file}: unknown front matter field "${key}"`);
    }
  }
  const title = fields.get("title");
  const description = fields.get("description");
  if (!title || !description) {
    throw new Error(`${file}: title and description are required`);
  }
  const nav = fields.get("nav");
  const body = source.slice(match[0].length);
  const prose = body.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, "");
  if (/^# /m.test(prose)) {
    throw new Error(`${file}: the title comes from front matter; remove the "# " heading`);
  }
  if (/^:::/m.test(prose)) {
    throw new Error(`${file}: use "> [!NOTE]" or "> [!WARNING]" instead of ":::" admonitions`);
  }
  if (/<!--|<\/?[a-zA-Z][a-zA-Z0-9-]*(\s[^>]*)?\/?>/.test(prose.replace(/`[^`\n]*`/g, ""))) {
    throw new Error(`${file}: raw HTML is shown as text; use Markdown, such as a "|" table`);
  }
  if (/^```\S*[ \t]+\S/m.test(body)) {
    throw new Error(`${file}: a code block names only its language; drop titles such as title="…"`);
  }
  return { meta: { title, description, ...(nav === undefined ? {} : { nav }) }, body };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;|&#\d+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const CALLOUTS: Readonly<Record<string, string>> = {
  NOTE: "Note",
  TIP: "Tip",
  WARNING: "Careful",
};

export function renderMarkdown(body: string): RenderedPage {
  const headings: Heading[] = [];
  const links: string[] = [];
  const used = new Set<string>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(text);
      },
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        let id = slugify(inner);
        for (let n = 2; used.has(id); n += 1) {
          id = `${slugify(inner)}-${n}`;
        }
        used.add(id);
        if (depth === 2) {
          headings.push({ id, text: inner.replace(/<[^>]+>/g, "") });
        }
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}">${inner}</a></h${depth}>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        links.push(href);
        const inner = this.parser.parseInline(tokens);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        const external = /^https?:\/\//.test(href);
        const extra = external ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${escapeHtml(href)}"${titleAttr}${extra}>${inner}</a>`;
      },
      code({ text, lang }: Tokens.Code) {
        const language = (lang ?? "").split(/\s/)[0] ?? "";
        const label = LANGUAGE_LABEL[language];
        const caption = label === undefined ? "" : `<span class="code-lang">${label}</span>`;
        return `<div class="code">${caption}<pre><code>${highlight(text, language)}</code></pre></div>\n`;
      },
      blockquote({ tokens }: Tokens.Blockquote) {
        const inner = this.parser.parse(tokens);
        const alert = /^<p>\[!([A-Z]+)\]\s*/.exec(inner);
        if (alert === null || alert[1] === undefined) {
          return `<blockquote>${inner}</blockquote>\n`;
        }
        const label = CALLOUTS[alert[1]];
        if (label === undefined) {
          throw new Error(`unknown callout [!${alert[1]}]`);
        }
        const rest = `<p>${inner.slice(alert[0].length)}`;
        return `<aside class="callout callout-${alert[1].toLowerCase()}"><p class="callout-label">${label}</p>${rest}</aside>\n`;
      },
      table(token: Tokens.Table) {
        const head = token.header
          .map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`)
          .join("");
        const rows = token.rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join("")}</tr>`,
          )
          .join("\n");
        return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  const html = marked.parse(body, { async: false });
  return { html, headings, links };
}

const LANGUAGE_LABEL: Readonly<Record<string, string>> = {
  javascript: "JavaScript",
  js: "JavaScript",
  typescript: "TypeScript",
  ts: "TypeScript",
  json: "JSON",
  bash: "Shell",
  sh: "Shell",
};
