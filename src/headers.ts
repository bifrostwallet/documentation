export const SPECULATION_RULES_FILE = "speculation-rules.json";
export const SPECULATION_RULES_CONTENT_TYPE = "application/speculationrules+json";

const HTTPS_ONLY_DIRECTIVES = new Set(["upgrade-insecure-requests"]);

const DIRECTIVES: readonly (readonly [string, readonly string[]])[] = [
  ["default-src", ["'none'"]],
  ["script-src", ["'none'"]],
  ["style-src", ["'self'"]],
  ["img-src", ["'self'"]],
  ["font-src", ["'self'"]],
  ["connect-src", ["'none'"]],
  ["object-src", ["'none'"]],
  ["base-uri", ["'none'"]],
  ["form-action", ["'none'"]],
  ["frame-ancestors", ["'none'"]],
  ["upgrade-insecure-requests", []],
];

export function contentSecurityPolicy(https = true): string {
  return DIRECTIVES.filter(([name]) => https || !HTTPS_ONLY_DIRECTIVES.has(name))
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");
}

const DENIED_FEATURES = [
  "accelerometer",
  "autoplay",
  "browsing-topics",
  "camera",
  "clipboard-read",
  "clipboard-write",
  "compute-pressure",
  "display-capture",
  "encrypted-media",
  "fullscreen",
  "gamepad",
  "geolocation",
  "gyroscope",
  "hid",
  "identity-credentials-get",
  "idle-detection",
  "local-fonts",
  "magnetometer",
  "microphone",
  "midi",
  "otp-credentials",
  "payment",
  "picture-in-picture",
  "publickey-credentials-create",
  "publickey-credentials-get",
  "screen-wake-lock",
  "serial",
  "storage-access",
  "sync-xhr",
  "usb",
  "window-management",
  "xr-spatial-tracking",
];

export function securityHeaders(https = true): Record<string, string> {
  return {
    "Content-Security-Policy": contentSecurityPolicy(https),
    ...(https
      ? { "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload" }
      : {}),
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Permitted-Cross-Domain-Policies": "none",
    "Permissions-Policy": DENIED_FEATURES.map((feature) => `${feature}=()`).join(", "),
    "Speculation-Rules": `"/${SPECULATION_RULES_FILE}"`,
  };
}

const NOT_PREFETCHED = ["/*.asc", "/*.xml", "/*.txt"];

function documentLinks(eagerness: string) {
  return {
    source: "document",
    where: { and: [{ href_matches: "/*" }, { not: { href_matches: NOT_PREFETCHED } }] },
    eagerness,
  };
}

export function speculationRules(): string {
  const rules = {
    prefetch: [documentLinks("moderate")],
    prerender: [documentLinks("conservative")],
  };
  return `${JSON.stringify(rules, null, 2)}\n`;
}
