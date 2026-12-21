import { SPECULATION_RULES_CONTENT_TYPE, SPECULATION_RULES_FILE } from "./headers.js";

const WEEK = 604800;
const YEAR = 31536000;

export interface CacheRule {
  readonly cacheControl: string;
  readonly pattern: RegExp;
}

export const CONTENT_HASHED = /^assets\/.+\.[0-9a-f]{12}\.[a-z0-9]+$/;

const HASHED: CacheRule = {
  cacheControl: `public, max-age=${YEAR}, immutable`,
  pattern: CONTENT_HASHED,
};
const NOT_FOUND: CacheRule = { cacheControl: "public, max-age=60", pattern: /^404\.html$/ };
const PAGES: CacheRule = {
  cacheControl: "public, max-age=0, s-maxage=86400, must-revalidate",
  pattern: /\.html$/,
};
const DISCOVERY: CacheRule = {
  cacheControl: "public, max-age=300, s-maxage=3600",
  pattern: new RegExp(
    `^(sitemap\\.xml|robots\\.txt|${SPECULATION_RULES_FILE.replace(".", "\\.")})$`,
  ),
};
const STATIC: CacheRule = { cacheControl: `public, max-age=${WEEK}`, pattern: /./ };

export const CACHE_RULES: readonly CacheRule[] = [HASHED, NOT_FOUND, PAGES, DISCOVERY, STATIC];

const UPLOAD_ORDER: readonly CacheRule[] = [HASHED, STATIC, DISCOVERY, NOT_FOUND, PAGES];

export function cacheRuleFor(file: string): CacheRule {
  const rule = CACHE_RULES.find((candidate) => candidate.pattern.test(file));
  if (rule === undefined) {
    throw new Error(`no cache rule for ${file}`);
  }
  return rule;
}

export function contentTypeFor(file: string): string {
  return file === SPECULATION_RULES_FILE ? SPECULATION_RULES_CONTENT_TYPE : "";
}

export function uploadPlan(files: readonly string[]): string {
  return UPLOAD_ORDER.flatMap((rule) =>
    files
      .filter((file) => cacheRuleFor(file) === rule)
      .map((file) => `${file}\t${rule.cacheControl}\t${contentTypeFor(file)}\n`),
  ).join("");
}
