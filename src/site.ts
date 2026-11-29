export interface NavGroup {
  readonly title: string;
  readonly pages: readonly string[];
}

export const SITE_URL = "https://docs.bifrostwallet.com";
export const SITE_NAME = "Bifrost Wallet Docs";
export const WEBSITE_URL = "https://bifrostwallet.com";
export const SUPPORT_URL = "https://support.bifrostwallet.com";
export const GITHUB_URL = "https://github.com/bifrostwallet";
export const APP_STORE_URL = "https://apps.apple.com/app/bifrost-wallet/id1577198351";
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.bifrostwallet.app";

export const NAV: readonly NavGroup[] = [
  {
    title: "Start here",
    pages: ["/"],
  },
  {
    title: "WalletConnect",
    pages: [
      "/integrate/walletconnect/",
      "/integrate/walletconnect/connect/",
      "/integrate/walletconnect/evm-blockchains/",
      "/integrate/walletconnect/utxo-blockchains/",
      "/integrate/walletconnect/xrp-ledger/",
    ],
  },
  {
    title: "In-app browser",
    pages: [
      "/integrate/web3-injection/",
      "/integrate/web3-injection/methods/",
      "/integrate/web3-injection/events/",
      "/integrate/web3-injection/chains/",
    ],
  },
  {
    title: "List an asset",
    pages: ["/list/", "/list/ftso-provider/", "/list/consuming-assets/"],
  },
];

export const REDIRECTS: Readonly<Record<string, string>> = {
  "/integrate/web3-injection/getting-started": "/integrate/web3-injection/",
};
