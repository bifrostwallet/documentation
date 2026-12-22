---
title: Data provider
description: List your FTSO data provider and its validators on Flare and Songbird.
---

List your data provider (and its validators) so Bifrost Wallet and other apps can show your logo, description, and entity metadata on Flare and Songbird.

One listing covers your **provider identity** and nested **validator NodeIDs**.

**List:** [bifrostwallet.com/list/provider](https://bifrostwallet.com/list/provider)

The [`ftso-signal-providers`](https://github.com/TowoLabs/ftso-signal-providers) repository is archived. Provider listings now live in the curated assets catalog published as [`@bifrostwallet/assets`](https://www.npmjs.com/package/@bifrostwallet/assets).

> [!NOTE]
> These listing requirements are a draft and open for discussion. We want feedback from as many providers as possible before the guidelines are fixed for 2027. Feedback is welcome.

## Prerequisites

* A registered FTSO entity on `eip155:14` (Flare) or `eip155:19` (Songbird)
* Control of the entity **identity address** (you will sign with it)
* A PNG or WebP logo (a transparent background is recommended); see [logo requirements](#logo-requirements)

## Submit via the listing form

1. Open [bifrostwallet.com/list/provider](https://bifrostwallet.com/list/provider)
2. Connect the wallet that holds your identity address (or paste the address). Bifrost loads entity data from the on-chain EntityManager and detects the network.
3. Enter name, description, website, optional social links, and upload your logo
4. Confirm the **Listing acknowledgement** checkbox
5. Sign EIP-712 typed data with the **identity address**
6. Submit: your listing is verified and curated into [`bifrostwallet/assets`](https://github.com/bifrostwallet/assets)

Submitting again updates a pending submission. To change a live listing later, go through the form again.

## Logo requirements

Upload **PNG or WebP** at least **128×128**. Larger images are fine; the form cover-fits and converts to the catalog form before hash/sign. A transparent background is recommended. The published `logo.webp` keeps that transparency.

* Exact **128×128** WebP
* Maximum file size **24 KB**
* Stored as `logo.webp`; `logoHash` is the SHA-256 of those WebP bytes

Preview shows the **converted** WebP. New intake rejects logos that are not this **128×128** WebP within **24 KB**.

A logo change on an entry that already has a self-signature changes `logoHash`. Re-upload the logo and sign the entry again through the listing form.

## What gets stored

Each provider lives under `data/providers/<chain>/<identityAddress>/` with `info.json`, `logo.webp`, and `signatures.json`. The chain directory is `eip155-14` (Flare) or `eip155-19` (Songbird).

| Field | Signed by identity? | Source |
| --- | --- | --- |
| `name`, `description`, `websiteURL`, `links` | yes | You |
| `identityAddress` | yes | The address you sign with |
| `acknowledgedResponsibilities` | yes | Portal checkbox (`true` for new submissions) |
| `logoHash` | yes | SHA-256 of `logo.webp` |
| `delegationAddress`, `signingPolicyAddress`, `submitAddress`, `submitSignaturesAddress`, `publicKey`, `validators` | no | On-chain snapshot, including validator NodeIDs. A nightly job may update these without a new signature |
| `logoURL` | no | Relative hosting path |
| `listed` | no | Granted by curators (see below the table) |
| `managementGroup` | no | Synced from that network’s PollingManagementGroup. Flare and Songbird each have their own group |
| `domainLinked` | no | Refreshed nightly from your website’s [domain linkage](#domain-linkage) proof |
| `dualNetwork` | no | Same brand present on both Flare and Songbird in the catalog |
| `firstTransaction` | no | Earliest known on-chain activity. It can be used to compare how long providers have been around, for example to tell long-standing providers from newcomers |

Curators grant `listed`, review listings and may delist a provider. They look at whether the provider is earning rewards (reward eligibility), whether its delegation fee and validator fees are reasonable for delegators, whether it is active and performing, and whether its listing information is accurate and up to date.

Signatures use **EIP-712** (`eth_signTypedData_v4`, domain `Bifrost Assets`). The domain `version` is `"2"` when the signature entry’s `version` is `2`, otherwise `"1"`. The signed fields are your listing text, `identityAddress`, `acknowledgedResponsibilities`, and `logoHash`. Version 2 also signs `signedAt` (the entry’s `date`), `nonce`, and `sealedHash`. The signature excludes `logoURL`, `listed`, `managementGroup`, `domainLinked`, `dualNetwork`, `firstTransaction`, and the chain snapshot (`delegationAddress`, `signingPolicyAddress`, `submitAddress`, `submitSignaturesAddress`, `publicKey`, `validators`).

Verify a listing with `getProviderListingVerification`. See [Provider verification](/list/consuming-assets/#provider-verification).

Changing a signed field needs a new self-signature. A logo change changes `logoHash`, so re-upload the logo and sign the entry again through the listing form.

The signature requirement is a **self-signature** by your identity address. Some listings stay unsigned until 31 December 2026 (date to be confirmed with the provider community). After a date finally determined together with the existing providers, listed providers without a valid self-signature and a linked domain (`domainLinked: true`) are delisted from Bifrost Wallet, and relisted when the requirements are met.

### Domain linkage

Domain linkage is required to be listed. Prove that your listing website is controlled by the same entity as the **identity address**. Publish a CAIP-2 prefixed record (`eip155:<chainId>:<identityAddress>`) using either or both methods below:

* **File:** `https://your-site/.well-known/providers.txt` (records separated by commas)
* **DNS TXT:** name `_providers.<your-host>` (value is the same record payload)

The listing form shows the exact value to copy for your entity.

#### One network or both

| Situation | Example contents |
| --- | --- |
| Flare only | `eip155:14:0xabc…` |
| Songbird only | `eip155:19:0xdef…` |
| Both (same website) | `eip155:14:0xabc…,eip155:19:0xdef…` |

```bash
curl -sS https://example.com/.well-known/providers.txt
# eip155:14:0x…,eip155:19:0x…

dig +short TXT _providers.example.com
# "eip155:14:0x…,eip155:19:0x…"
```

The unsigned `domainLinked` flag is refreshed nightly; you can pre-check with tooling in [`bifrostwallet/assets`](https://github.com/bifrostwallet/assets) (`./yarn verify:provider-domains`).

## Catalog vs `listed`

Accepted submissions enter the **catalog** with name, logo, and metadata. That data is available for confirmations, deep links, and apps that already know the provider.

`listed: true` is curator-granted and is what Bifrost Wallet uses for **picker / discovery** UIs. Requirements include:

* Private outreach on file (sealed via the listing portal)
* `domainLinked: true`
* Trustworthy / Resilient / Independent bar (signed `acknowledgedResponsibilities`)
* **Available** participation: actively submitting and earning FSP rewards with healthy uptime; running FDC, FSP, feed provider, validators, and an RPC node; enough self-bond, vote power, and stake

### Node upgrades and incidents

Every listed provider, including grandfathered ones, keeps its node software up to date and has **72 hours** to:

* Install a required node upgrade, or a release that fixes a network issue, counted from its release. If the upgrade activates sooner, install it before then
* Restore an offline validator, or a data provider that has stopped submitting

Keep your contact details on file current, and reply when curators contact you about an incident. Curators may delist a provider that misses these deadlines or has repeated downtime. It can be listed again once it is upgraded and healthy.

### Initial listing guidelines

Curator bar for new providers to receive `listed: true` is still to be determined together with the existing provider community. The initial suggestion, still to be finalized:

| Guideline | Flare | Songbird |
| --- | --- | --- |
| Self-bond | ≥ 9M FLR | — |
| Validators | ≥ 2 | — |
| External stake | ≥ 20 unique P-chain stakers and ≥ 2M FLR | — |
| Total size | ≥ 100M FLR, WFLR vote power and P-chain stake combined | ≥ 40M WSGB vote power |
| Songbird (canary) catalog entry | Preferred | — |

Self-bond counts toward the Flare total. A provider that meets these guidelines is eligible for review.

**Grandfathering:** Providers active on Songbird or Flare, earning rewards and listed today are grandfathered; the initial listing guidelines apply only to new providers. [Node upgrades and incidents](#node-upgrades-and-incidents) applies to every listed provider. Some listings stay unsigned until 31 December 2026 (date to be confirmed with the provider community). Providers listed before the repository went public keep `listed: true` until that date without completing domain linkage or ownership signatures. After a date finally determined together with the existing provider community, listed providers without a valid self-signature and a linked domain (`domainLinked: true`) are delisted, and relisted when the requirements are met.

### Guidance for apps that consume provider data

1. **Hide** providers without `listed` in searchable picker lists
2. **Show** all providers when a choice is already made (confirmations, details)

See [Consuming assets](/list/consuming-assets/).

## References

* [bifrostwallet/assets](https://github.com/bifrostwallet/assets)
* [Flare FTSO docs](https://dev.flare.network/)
