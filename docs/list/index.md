---
title: List an asset
nav: Overview
description: How Bifrost Wallet curates logos, names and links, and what you can list.
---

Bifrost Wallet curates off-chain metadata (logos, names, links) for assets that appear in the wallet. The source of truth is [`bifrostwallet/assets`](https://github.com/bifrostwallet/assets). Published data is available as [`@bifrostwallet/assets`](https://www.npmjs.com/package/@bifrostwallet/assets). See [Consuming assets](/list/consuming-assets/).

## What you can list

| Type | Form |
| --- | --- |
| [Data provider](/list/ftso-provider/) | [bifrostwallet.com/list/provider](https://bifrostwallet.com/list/provider) |

The team also curates tokens, dapps, and contracts.

Start at [bifrostwallet.com/list](https://bifrostwallet.com/list/) for the listing hub. Additional asset types may be documented here as the assets repository grows. There are **no paid listing fees** for the flows covered in these docs.

## How provider submissions work

```
Provider → listing form (sign) → verified → curated into bifrostwallet/assets → NPM package
```

You do not need a GitHub account to submit a provider through the listing form. Curators review before the listing goes live; submission does not guarantee acceptance.

Logos should be PNG or WebP. A transparent background is recommended. The published `logo.webp` is **128×128**, at most **24 KB**, and keeps that transparency. A logo change on an entry that already has a self-signature changes `logoHash`. Re-upload the logo and sign the entry again. See [Logo requirements](/list/ftso-provider/#logo-requirements).

For data providers, acceptance into the catalog (name and logo) is separate from `listed: true`, which Bifrost Wallet uses for picker visibility. See [Data provider](/list/ftso-provider/#catalog-vs-listed).
