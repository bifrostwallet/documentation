import { escapeHtml } from "./html.js";
import { APP_STORE_URL, GET_APP_URL, PLAY_STORE_URL } from "./site.js";

const DIALOG_ID = "get-app";

const STORES = [
  {
    name: "App Store",
    href: APP_STORE_URL,
    viewBox: "0 -1 16 17",
    paths: `<path fill="currentColor" d="M14.1688 4.9544C14.075 5.0264 12.4174 5.9496 12.4174 8.0024C12.4174 10.3768 14.5266 11.2168 14.5897 11.2376C14.58 11.2888 14.2546 12.388 13.4776 13.508C12.7848 14.4936 12.0613 15.4776 10.9605 15.4776C9.85978 15.4776 9.5765 14.8456 8.3058 14.8456C7.06747 14.8456 6.62717 15.4984 5.62032 15.4984C4.61347 15.4984 3.91094 14.5864 3.1032 13.4664C2.16757 12.1512 1.41162 10.108 1.41162 8.1688C1.41162 5.0584 3.4577 3.4088 5.4714 3.4088C6.54138 3.4088 7.4333 4.1032 8.10507 4.1032C8.74447 4.1032 9.74161 3.3672 10.9589 3.3672C11.4202 3.3672 13.0778 3.4088 14.1688 4.9544ZM10.381 2.0504C10.8844 1.46 11.2406 0.6408 11.2406 -0.1784C11.2406 -0.292 11.2308 -0.4072 11.2098 -0.5C10.3907 -0.4696 9.41625 0.0392001 8.82865 0.7128C8.36731 1.2312 7.93673 2.0504 7.93673 2.8808C7.93673 3.0056 7.95777 3.1304 7.96748 3.1704C8.01928 3.18 8.10346 3.1912 8.18763 3.1912C8.92253 3.1912 9.84683 2.7048 10.381 2.0504Z"/>`,
  },
  {
    name: "Google Play",
    href: PLAY_STORE_URL,
    viewBox: "0 0 18 18",
    paths: `<path fill="currentColor" d="M17.7281 13.6212C17.7223 13.5861 17.7168 13.5513 17.7107 13.5166C17.674 13.3011 17.6283 13.088 17.5752 12.8779C17.482 12.5109 17.3647 12.1527 17.2247 11.8057C17.1064 11.5119 16.9717 11.2261 16.8222 10.949C16.6299 10.5933 16.4131 10.2517 16.1736 9.92696C15.8799 9.52896 15.5518 9.15608 15.1937 8.81247C15.0434 8.66807 14.8878 8.52871 14.7273 8.39519C14.3794 8.10517 14.0078 7.84109 13.6164 7.60505C13.6198 7.59959 13.6227 7.59375 13.6262 7.58829C13.8055 7.28906 13.9854 6.99022 14.1647 6.691C14.3401 6.39887 14.5154 6.10673 14.6908 5.81462C14.8171 5.60495 14.943 5.39484 15.0685 5.18516C15.0983 5.13535 15.1219 5.08388 15.1395 5.03116C15.1887 4.88426 15.1908 4.72982 15.1514 4.58626C15.1414 4.5507 15.1292 4.51596 15.1145 4.48207C15.0997 4.44815 15.0825 4.41509 15.063 4.38329C14.9959 4.27448 14.9 4.17989 14.7796 4.11082C14.6731 4.04973 14.554 4.01331 14.432 4.00286C14.3807 3.99867 14.3292 3.99908 14.278 4.00411C14.2357 4.00829 14.1938 4.01584 14.152 4.02629C14.0036 4.06437 13.8657 4.14306 13.7585 4.25688C13.7199 4.2979 13.6851 4.34312 13.6552 4.3929C13.5292 4.60258 13.4033 4.81269 13.2775 5.02236L12.7514 5.89874C12.5721 6.19799 12.3922 6.4968 12.2129 6.79605C12.1934 6.82868 12.1735 6.86132 12.154 6.8944C12.1268 6.88392 12.0999 6.87346 12.0727 6.86341C11.0838 6.4993 10.011 6.30011 8.88955 6.30011C8.85891 6.30011 8.82854 6.30011 8.79764 6.30052C7.80061 6.31013 6.84266 6.47755 5.9489 6.77805C5.84563 6.81279 5.74342 6.84961 5.642 6.88813C5.62378 6.85757 5.60503 6.82702 5.58707 6.79646C5.40773 6.49721 5.22787 6.1984 5.04854 5.89915C4.87317 5.60704 4.6978 5.31491 4.52242 5.02277C4.39618 4.8131 4.27019 4.60301 4.14474 4.39334C4.11463 4.34353 4.08003 4.29833 4.04147 4.25732C3.93424 4.14346 3.79638 4.06478 3.64794 4.0267C3.60621 4.01625 3.56422 4.00872 3.5217 4.00454C3.47072 3.99951 3.41922 3.99908 3.36798 4.00326C3.24596 4.01331 3.12685 4.04973 3.02014 4.11125C2.89971 4.18029 2.80463 4.27489 2.73701 4.3837C2.71747 4.4155 2.70004 4.44858 2.68551 4.48248C2.67072 4.51637 2.65804 4.55111 2.64854 4.58669C2.60918 4.73023 2.61129 4.88466 2.66016 5.03157C2.67812 5.08432 2.70136 5.13578 2.7312 5.1856C2.85745 5.39527 2.98343 5.60536 3.10889 5.81503C3.28452 6.10717 3.45989 6.3993 3.63527 6.69141C3.8146 6.99066 3.9942 7.28947 4.17353 7.58872C4.17485 7.59122 4.1767 7.59375 4.17802 7.59625C3.81618 7.81347 3.47204 8.05411 3.14718 8.31735C2.95253 8.47515 2.76501 8.64044 2.58541 8.81329C2.22754 9.15689 1.89977 9.5298 1.60555 9.92781C1.36573 10.2526 1.14863 10.5937 0.956885 10.9498C0.807396 11.2269 0.672698 11.5127 0.554375 11.8065C0.414395 12.1535 0.297128 12.5117 0.203895 12.8788C0.150808 13.0889 0.105645 13.3015 0.0684046 13.5174C0.06233 13.5522 0.056783 13.5873 0.0512366 13.6221C0.0311639 13.7472 0.0142622 13.8732 0 14H17.7778C17.7635 13.8732 17.7466 13.7472 17.7268 13.6221L17.7281 13.6212Z"/><path fill="black" d="M13.5133 11.6256C13.8691 11.397 13.9208 10.8679 13.6287 10.444C13.3369 10.02 12.8118 9.86177 12.4563 10.0904C12.1005 10.3191 12.0488 10.8482 12.3409 11.2721C12.6327 11.6961 13.1578 11.8543 13.5133 11.6256Z"/><path fill="black" d="M5.45276 11.2736C5.74487 10.8496 5.6931 10.3206 5.33733 10.0919C4.98157 9.86322 4.45678 10.0215 4.16467 10.4454C3.87282 10.8694 3.92459 11.3984 4.28009 11.6271C4.63585 11.8558 5.16091 11.6975 5.45276 11.2736Z"/>`,
  },
] as const;

function label(): string {
  const size = 16;
  return `Get Bifrost Wallet<span class="aurora-go" aria-hidden="true"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="M3 8h10M9 4l4 4-4 4"/></svg></span>`;
}

export function getAppButton(size: "small" | "large"): string {
  const className = size === "small" ? "aurora aurora-small" : "aurora";
  return `<button type="button" class="${className} get-app-open" popovertarget="${DIALOG_ID}" aria-haspopup="dialog">${label()}</button><a class="${className} get-app-link" href="${escapeHtml(GET_APP_URL)}">${label()}</a>`;
}

function storeLinks(): string {
  return STORES.map(
    ({ name, href, viewBox, paths }) =>
      `<li><a class="get-app-store" href="${escapeHtml(href)}" target="_blank" rel="noopener"><svg viewBox="${viewBox}" aria-hidden="true">${paths}</svg>${name}</a></li>`,
  ).join("");
}

function corners(): string {
  return ["left-top", "right-top", "left-bottom", "right-bottom"]
    .map(
      (corner) =>
        `<svg class="get-app-corner get-app-corner-${corner}" viewBox="0 0 9 9" aria-hidden="true"><path d="M8 1H1V9"/></svg>`,
    )
    .join("");
}

export function getAppDialog(): string {
  return `<div id="${DIALOG_ID}" class="get-app" popover="auto">
<button type="button" class="get-app-backdrop" tabindex="-1" aria-hidden="true" popovertarget="${DIALOG_ID}" popovertargetaction="hide"></button>
<div class="get-app-dialog" role="dialog" aria-modal="true" aria-labelledby="${DIALOG_ID}-title" aria-describedby="${DIALOG_ID}-text">
<button type="button" class="get-app-close" autofocus popovertarget="${DIALOG_ID}" popovertargetaction="hide" aria-label="Close"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9"/></svg></button>
<img class="get-app-icon" src="/img/app-icon.png" alt="" width="56" height="56" loading="lazy">
<p id="${DIALOG_ID}-title" class="get-app-title">Get Bifrost Wallet</p>
<p id="${DIALOG_ID}-text" class="get-app-text">Point your phone’s camera at the code. It opens the right store for your device.</p>
<div class="get-app-frame">${corners()}<div class="get-app-tile"><img src="/img/get-app-qr.svg" alt="QR code that opens the Bifrost Wallet download page" width="168" height="168" loading="lazy"></div></div>
<ul class="get-app-stores">${storeLinks()}</ul>
</div>
</div>`;
}
