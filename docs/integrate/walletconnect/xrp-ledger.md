---
title: XRP Ledger
description: Chains, methods, transaction rules and examples for the xrpl namespace.
---

WalletConnect namespace: `xrpl`.

## Chain IDs

| Blockchain | CAIP-2 Chain ID |
| --- | --- |
| XRP Ledger | `xrpl:0` |
| XRP Ledger testnet | `xrpl:1` |

## Getting the user’s address

There is **no** `xrpl_getAccounts` (or similar) over WalletConnect. After session approval, read CAIP-10 accounts from the session and strip the chain prefix.

```javascript
// After: const session = await approval();
const caip10 = session.namespaces.xrpl?.accounts?.[0];
// e.g. "xrpl:0:rN7n7otQDd6FczFgLdlqtyMVrn3LNU8Z"
if (!caip10) throw new Error("No XRPL account in session");

const [, chainRef, address] = caip10.split(":");
const chainId = `xrpl:${chainRef}`; // "xrpl:0" or "xrpl:1"

console.log(address); // classic r-address — use as tx_json.Account
```

Reown’s XRPL RPC only defines signing methods; address discovery is session metadata ([CAIP-10](https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-10.md)).

## Methods

Bifrost supports two XRPL session methods:

| Method | Use |
| --- | --- |
| `xrpl_signTransaction` | Sign a transaction alone: for the connected account, or for an account whose regular key the connected account holds |
| `xrpl_signTransactionFor` | Add `tx_signer`’s signature to a multi-signed transaction. `tx_signer` is the connected account, or a signer account whose regular key the connected account holds |

> [!NOTE]
> Older Bifrost Wallet versions do not have `xrpl_signTransactionFor`. **Propose it under `optionalNamespaces`**, keep `xrpl_signTransaction` in `requiredNamespaces`, and check `session.namespaces.xrpl.methods` before you call it. A required method the wallet lacks fails the whole connection.

### xrpl_signTransaction

Sign an XRPL transaction. Bifrost can autofill missing fields and optionally submit the signed transaction.

**Params**

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `tx_json` | object | required | Transaction JSON (`TransactionType` + fields) |
| `autofill` | boolean | `true` | Fill sequence, fee, last ledger sequence, etc. |
| `submit` | boolean | `true` | Submit to the network after signing |

**Result:** `{ tx_json }` — signed transaction envelope fields returned by the wallet (includes autofilled fields, `TxnSignature`, and usually `hash` when submitted).

Set `submit: false` if you want a signed payload to broadcast yourself (you must serialize to `tx_blob` and submit to an XRPL node).

**Signing with a regular key.** If the connected account is another account’s regular key, send `xrpl_signTransaction` with that other account in `tx_json.Account`. Bifrost Wallet signs with the connected account’s key and returns a single signature: `SigningPubKey` and `TxnSignature` at the top level. The confirmation shows the account the transaction is for. **Do not use `xrpl_signTransactionFor` for this** — it returns a `Signers` entry, which the ledger refuses for an account without a signer list.

### xrpl_signTransactionFor

Add one signature to a multi-signed transaction. `tx_signer` is on the signer list of the account in `tx_json.Account`. It is the connected account, or a signer account whose regular key is the connected account. Bifrost Wallet signs the transaction exactly as sent, returns its own `Signers` entry, and never submits. Your dapp collects signatures from enough signers to reach the quorum, combines the entries and submits the transaction itself.

**Params**

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `tx_signer` | string | required | Classic address of the signer: the connected account, or a signer account whose regular key is the connected account |
| `tx_json` | object | required | The complete transaction for the multi-signed account |
| `autofill` | boolean | — | Must be `false`. Every signer must sign the same transaction. |
| `submit` | boolean | — | Must be `false`. Submit once enough signers have signed. |

**Rules for `tx_json`.** Bifrost Wallet refuses the request unless all of these hold:

* `Account` is not `tx_signer`. To sign for the connected account itself, use `xrpl_signTransaction`.
* `SigningPubKey` is `""` or left out.
* `Sequence` (or `TicketSequence`) and `Fee` are set. A multi-signed transaction pays a higher fee: the base fee × (1 + number of signers).
* It is not a `Batch`. Sign a batch with `xrpl_signTransaction`.

Bifrost Wallet removes `NetworkID` before signing, so leave it out of the transaction you combine.

**Result:** `{ tx_json }` — the transaction you sent with `SigningPubKey: ""` and a `Signers` array holding only this signer’s entry (`Account`, `SigningPubKey`, `TxnSignature`). Merge the entries from every signer, sort them by account ID, and submit.

```javascript
const methods = session.namespaces.xrpl?.methods ?? [];
if (!methods.includes("xrpl_signTransactionFor")) {
  throw new Error("This wallet cannot multi-sign");
}

const result = await client.request({
  topic: session.topic,
  chainId: "xrpl:0",
  request: {
    method: "xrpl_signTransactionFor",
    params: {
      tx_signer: address,
      autofill: false,
      submit: false,
      tx_json: {
        TransactionType: "Payment",
        Account: multiSignedAccount,
        Destination: "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
        Amount: "1000000",
        Sequence: 42,
        Fee: "36", // 12 drops × (1 + 2 signers)
        LastLedgerSequence: 90000000,
        SigningPubKey: "",
      },
    },
  },
});

const [entry] = result.tx_json.Signers;
console.log(entry.Signer.Account, entry.Signer.TxnSignature);
```

### Supported TransactionType values

| Area | `TransactionType` |
| --- | --- |
| Payments | `Payment`, `CheckCreate`, `CheckCash`, `CheckCancel`, `EscrowCreate`, `EscrowFinish`, `EscrowCancel`, `PaymentChannelCreate`, `PaymentChannelFund`, `PaymentChannelClaim`, `DepositPreauth` |
| Tokens and trust lines | `TrustSet`, `Clawback`, `MPTokenAuthorize`, `MPTokenIssuanceCreate`, `MPTokenIssuanceSet`, `MPTokenIssuanceDestroy` |
| DEX and AMM | `OfferCreate`, `OfferCancel`, `AMMCreate`, `AMMDeposit`, `AMMWithdraw`, `AMMVote`, `AMMBid`, `AMMDelete`, `AMMClawback` |
| NFTs | `NFTokenMint`, `NFTokenBurn`, `NFTokenModify`, `NFTokenCreateOffer`, `NFTokenAcceptOffer`, `NFTokenCancelOffer` |
| Account | `AccountSet`, `AccountDelete`, `SetRegularKey`, `SignerListSet`, `TicketCreate`, `DelegateSet`, `LedgerStateFix` |
| Credentials, DIDs, oracles and permissioned domains | `CredentialCreate`, `CredentialAccept`, `CredentialDelete`, `DIDSet`, `DIDDelete`, `OracleSet`, `OracleDelete`, `PermissionedDomainSet`, `PermissionedDomainDelete` |
| Batch | `Batch` |

Other transaction types are rejected, including the `XChain…` bridge transactions.

### Batch

A `Batch` applies 2 to 8 inner transactions together. Every inner transaction uses the same `Account` as the batch. Bifrost signs a batch for that one account. A batch that includes another account, or a `BatchSigners` field, is rejected.

Set exactly one mode in `Flags`:

| Mode | `Flags` | If an inner transaction fails |
| --- | --- | --- |
| `tfAllOrNothing` | `65536` | None of them is applied |
| `tfOnlyOne` | `131072` | Only the first one that succeeds is applied |
| `tfUntilFailure` | `262144` | They run in order until one fails |
| `tfIndependent` | `524288` | Each one is applied on its own |

`tfFullyCanonicalSig` (`2147483648`) may be set with that mode. Any other value is rejected.

Each inner transaction is one of the types in the table above. A nested `Batch` is rejected. Put them in `RawTransactions` as `{ "RawTransaction": { … } }`.

An inner transaction includes `tfInnerBatchTxn` (`1073741824`) in `Flags`, `Fee` `"0"` and `SigningPubKey` `""`, and has no `TxnSignature` or `Signers`. Other flags for that transaction type may be set as well. With `autofill: true`, Bifrost adds a missing flag, fee and signing key. If you set one of them, it must already be that value. With `autofill: false`, each inner transaction must already have them, and a `Sequence` (`0` when it uses a `TicketSequence`).

The outer `Fee` is the fee for the whole batch. Inner transactions pay nothing. Leave the outer `Fee` out with `autofill: true` and Bifrost sets it. A fee above 10 XRP (`"10000000"` drops) is rejected.

### Transaction rules

Bifrost checks `tx_json` before it shows the request to the user. A request that breaks one of these rules is rejected with error code `-32060` and is not shown:

* **Known fields only.** `tx_json` may contain only the fields the XRP Ledger defines for its `TransactionType`, each in its standard JSON form. An unknown field, a missing required field or a value of the wrong type is rejected.
* **Fee limit.** A `Fee` above 10 XRP (`"10000000"` drops) is rejected. On a `Batch`, that limit applies to the outer fee. Leave `Fee` out with `autofill: true` to let Bifrost set it.
* **No signatures.** Do not send `TxnSignature` or `Signers`. Bifrost adds the signature itself.
* **No `Delegate`.** Transactions sent on behalf of another account are not supported.

An unsupported `TransactionType` gets the same error code with the message `Unsupported transaction`.

## Connect + Payment example

```javascript
import { SignClient } from "@walletconnect/sign-client";

const client = await SignClient.init({
  projectId: process.env.REOWN_PROJECT_ID,
  metadata: {
    name: "My XRPL Dapp",
    description: "Example",
    url: "https://example.com",
    icons: ["https://example.com/icon.png"],
  },
});

const { uri, approval } = await client.connect({
  requiredNamespaces: {
    xrpl: {
      methods: ["xrpl_signTransaction"],
      chains: ["xrpl:0"],
      events: [],
    },
  },
  optionalNamespaces: {
    xrpl: {
      methods: ["xrpl_signTransactionFor"],
      chains: ["xrpl:0"],
      events: [],
    },
  },
});

// Desktop: show `uri` as a QR code.
// Mobile: open bifrostwallet://wc?uri=${encodeURIComponent(uri)}
const session = await approval();

const caip10 = session.namespaces.xrpl.accounts[0];
const address = caip10.split(":")[2];
const chainId = "xrpl:0";

const result = await client.request({
  topic: session.topic,
  chainId,
  request: {
    method: "xrpl_signTransaction",
    params: {
      autofill: true,
      submit: true,
      tx_json: {
        TransactionType: "Payment",
        Account: address,
        Destination: "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
        Amount: "1000000", // 1 XRP in drops
      },
    },
  },
});

console.log(result.tx_json.hash);
```

### TrustSet example

```javascript
const result = await client.request({
  topic: session.topic,
  chainId: "xrpl:0",
  request: {
    method: "xrpl_signTransaction",
    params: {
      autofill: true,
      submit: true,
      tx_json: {
        TransactionType: "TrustSet",
        Account: address,
        LimitAmount: {
          currency: "USD",
          issuer: "rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B",
          value: "1000",
        },
      },
    },
  },
});
```

## Events

Propose `events: []` for XRPL unless you need something specific. Do not rely on `accountsChanged` / `chainChanged` over WalletConnect for XRPL — re-read `session.namespaces.xrpl.accounts` after reconnect if the user pairs again.

## References

* [XRPL transaction formats](https://xrpl.org/docs/references/protocol/transactions)
* [XRPL Batch](https://xrpl.org/docs/references/protocol/transactions/types/batch)
* [XRPL multi-signing](https://xrpl.org/docs/concepts/accounts/multi-signing)
* [Reown XRPL RPC](https://docs.reown.com/advanced/multichain/rpc-reference/xrpl-rpc)
* [CAIP-10](https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-10.md)
