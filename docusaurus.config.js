import { themes as prismThemes } from "prism-react-renderer";

const config = {
  title: "Bifrost Wallet Docs",
  tagline: "Integrate with Bifrost Wallet and list curated assets",
  favicon: "img/favicon.png",

  url: "https://docs.bifrostwallet.com",
  baseUrl: "/",
  // Match the GCS bucket: path/ is 200, and the slashless path 301s to path/index.html.
  trailingSlash: true,

  // Inline JS/CSS: incompatible with a strict CSP on the LB/backend bucket.
  baseUrlIssueBanner: false,

  onBrokenLinks: "throw",

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  plugins: [
    [
      "@docusaurus/plugin-content-docs",
      {
        routeBasePath: "/",
        sidebarPath: "./sidebars.js",
        editUrl: "https://github.com/bifrostwallet/documentation/edit/main/",
      },
    ],
    "@docusaurus/plugin-sitemap",
  ],

  themes: [
    [
      "@docusaurus/theme-classic",
      {
        customCss: "./src/css/custom.css",
      },
    ],
  ],

  themeConfig: {
    image: "img/logo.svg",
    colorMode: {
      defaultMode: "dark",
      disableSwitch: true,
      respectPrefersColorScheme: false,
    },
    navbar: {
      // Shown beside the logo as a small "Docs" tag, as on docs.xrptoolkit.com.
      title: "Docs",
      logo: {
        alt: "Bifrost Wallet",
        src: "img/logo.svg",
        href: "/",
      },
      items: [
        {
          href: "https://support.bifrostwallet.com",
          label: "Support",
          position: "right",
        },
        {
          // The "aurora glass" call to action from the Bifrost Wallet site.
          href: "https://bifrostwallet.com",
          label: "Get Bifrost Wallet",
          position: "right",
          className: "navbar-aurora",
        },
      ],
    },
    footer: {
      style: "dark",
      links: [
        {
          title: "Bifrost Wallet",
          items: [
            { label: "Website", href: "https://bifrostwallet.com" },
            { label: "XRP Wallet", href: "https://bifrostwallet.com/wallets/xrp-wallet/" },
            { label: "Flare Wallet", href: "https://bifrostwallet.com/wallets/flare-wallet/" },
            { label: "Security", href: "https://bifrostwallet.com/security/" },
          ],
        },
        {
          title: "Developers",
          items: [
            { label: "Quickstart", to: "/" },
            { label: "WalletConnect", to: "/integrate/walletconnect/" },
            { label: "Web3 Injection", to: "/integrate/web3-injection/" },
            { label: "List an asset", to: "/list/" },
            { label: "GitHub", href: "https://github.com/bifrostwallet" },
          ],
        },
        {
          title: "Get the app",
          items: [
            { label: "App Store", href: "https://apps.apple.com/app/bifrost-wallet/id1577198351" },
            {
              label: "Google Play",
              href: "https://play.google.com/store/apps/details?id=com.bifrostwallet.app",
            },
            { label: "Support", href: "https://support.bifrostwallet.com" },
          ],
        },
      ],
      copyright: "Your keys never leave your wallet. © Bifrost Software Ltd",
    },
    prism: {
      theme: prismThemes.oneDark,
      darkTheme: prismThemes.oneDark,
      additionalLanguages: ["bash", "json", "typescript"],
    },
  },
};

export default config;
