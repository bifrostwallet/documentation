import { escapeHtml } from "./html.js";

/**
 * A small build-time highlighter for the languages these docs use:
 * JavaScript, TypeScript, JSON and shell. It marks comments, strings,
 * keywords, numbers, literals and function names with classes; the
 * stylesheet colours them. It reads tokens, not grammar, which is enough for
 * example code. Anything else is printed as plain, escaped text.
 */

type Kind =
  | "comment"
  | "string"
  | "keyword"
  | "number"
  | "literal"
  | "function"
  | "property"
  | "flag";

interface Rule {
  readonly kind: Kind | null;
  readonly pattern: RegExp;
}

const JS_KEYWORDS = [
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "delete",
  "do",
  "else",
  "export",
  "extends",
  "finally",
  "for",
  "from",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "interface",
  "let",
  "new",
  "of",
  "return",
  "satisfies",
  "static",
  "switch",
  "this",
  "throw",
  "try",
  "type",
  "typeof",
  "var",
  "void",
  "while",
  "yield",
];

const JS_RULES: readonly Rule[] = [
  { kind: "comment", pattern: /\/\/[^\n]*|\/\*[\s\S]*?\*\// },
  { kind: "string", pattern: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`/ },
  { kind: "number", pattern: /\b(?:0[xX][\da-fA-F_]+n?|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?)\b/ },
  { kind: "literal", pattern: /\b(?:true|false|null|undefined|NaN|Infinity)\b/ },
  { kind: "keyword", pattern: new RegExp(`\\b(?:${JS_KEYWORDS.join("|")})\\b`) },
  { kind: "function", pattern: /\b[A-Za-z_$][\w$]*(?=\s*\()/ },
  { kind: null, pattern: /[A-Za-z_$][\w$]*|\s+|./ },
];

const JSON_RULES: readonly Rule[] = [
  { kind: "property", pattern: /"(?:\\.|[^"\\\n])*"(?=\s*:)/ },
  { kind: "string", pattern: /"(?:\\.|[^"\\\n])*"/ },
  { kind: "number", pattern: /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/ },
  { kind: "literal", pattern: /\b(?:true|false|null)\b/ },
  { kind: null, pattern: /\s+|./ },
];

const SHELL_RULES: readonly Rule[] = [
  { kind: "comment", pattern: /(?<=^|\s)#[^\n]*/ },
  { kind: "string", pattern: /"(?:\\.|[^"\\])*"|'[^']*'/ },
  { kind: "flag", pattern: /(?<=\s)--?[A-Za-z][\w-]*/ },
  { kind: "function", pattern: /(?<=^|[|&;]\s*)[A-Za-z_./][\w./-]*/m },
  { kind: null, pattern: /[^\s"'#|&;]+|\s+|./ },
];

const RULES: Readonly<Record<string, readonly Rule[]>> = {
  javascript: JS_RULES,
  js: JS_RULES,
  typescript: JS_RULES,
  ts: JS_RULES,
  json: JSON_RULES,
  bash: SHELL_RULES,
  sh: SHELL_RULES,
};

/** Highlighted HTML for `code` in `language`; plain escaped text for any other language. */
export function highlight(code: string, language: string): string {
  const rules = RULES[language];
  if (rules === undefined) {
    return escapeHtml(code);
  }
  const sticky = rules.map((rule) => ({
    kind: rule.kind,
    pattern: new RegExp(rule.pattern.source, `${rule.pattern.flags.replace("g", "")}y`),
  }));
  let html = "";
  let index = 0;
  while (index < code.length) {
    let matched = false;
    for (const rule of sticky) {
      rule.pattern.lastIndex = index;
      const match = rule.pattern.exec(code);
      if (match === null || match[0].length === 0) {
        continue;
      }
      const text = escapeHtml(match[0]);
      html += rule.kind === null ? text : `<span class="tok-${rule.kind}">${text}</span>`;
      index += match[0].length;
      matched = true;
      break;
    }
    if (!matched) {
      html += escapeHtml(code.charAt(index));
      index += 1;
    }
  }
  return html;
}
