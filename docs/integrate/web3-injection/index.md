---
title: Web3 injection
nav: Overview
description: Bifrost Wallet’s in-app browser gives your dapp an injected EIP-1193 provider. Detect it, connect, sign and send.
---

When a user opens your dapp in Bifrost Wallet’s **in-app browser**, Bifrost injects an EIP-1193 provider as `window.ethereum` and announces itself via [EIP-6963](https://eips.ethereum.org/EIPS/eip-6963).

> [!NOTE]
> Injection is **EVM only**. Bitcoin, Litecoin, Dogecoin, and XRP Ledger are available through [WalletConnect](/integrate/walletconnect/), not the injected provider.

With **Dapp connectivity** turned off in the wallet’s optional features, requests to the injected provider are refused with error `4900`.

## Provider identity

| Property | Value |
| --- | --- |
| `window.ethereum` | Always set in the in-app browser |
| EIP-6963 `rdns` | `com.bifrostwallet` |
| EIP-6963 `name` | `Bifrost Wallet` |
| `ethereum.isBifrost` | `true` |
| Default chain (mainnet mode) | Flare (`0xe` / `14`) |
| Default chain (testnet mode) | Flare Coston2 (`0x72` / `114`) |

> [!WARNING]
> The provider also sets `isMetaMask: true` for compatibility with older dapps. Prefer EIP-6963 or `ethereum.isBifrost` when detecting Bifrost among multiple wallets.

## Detect Bifrost

Prefer EIP-6963. Fall back to `window.ethereum.isBifrost` if needed.

```javascript
function getBifrostProvider() {
  return new Promise((resolve) => {
    const onAnnounce = (event) => {
      const { info, provider } = event.detail;
      if (info.rdns === "com.bifrostwallet") {
        window.removeEventListener("eip6963:announceProvider", onAnnounce);
        resolve(provider);
      }
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    // Fallback if no announcement arrives
    setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      if (window.ethereum?.isBifrost) {
        resolve(window.ethereum);
      } else {
        resolve(null);
      }
    }, 100);
  });
}
```

## Request accounts

```javascript
const ethereum = await getBifrostProvider();
if (!ethereum) throw new Error("Open this page in Bifrost Wallet");

const accounts = await ethereum.request({ method: "eth_requestAccounts" });
// accounts[0] is the single approved address for this origin
```

The user sees a permission prompt. Bifrost approves **one account** per origin.

## Sign typed data

Prefer **EIP-712** (`eth_signTypedData_v4`) over `personal_sign`. Typed data is clearer for users and safer for structured application messages.

```javascript
const from = accounts[0];
const chainId = Number(await ethereum.request({ method: "eth_chainId" }));

const signature = await ethereum.request({
  method: "eth_signTypedData_v4",
  params: [
    from,
    JSON.stringify({
      types: {
        EIP712Domain: [
          { name: "name", type: "string" },
          { name: "version", type: "string" },
          { name: "chainId", type: "uint256" },
        ],
        Greeting: [{ name: "text", type: "string" }],
      },
      primaryType: "Greeting",
      domain: {
        name: "My Dapp",
        version: "1",
        chainId,
      },
      message: {
        text: "Hello from my dapp",
      },
    }),
  ],
});
```

`personal_sign` is still supported when you need a plain UTF-8 / hex message; use typed data for anything structured.

## Send a transaction

```javascript
const txHash = await ethereum.request({
  method: "eth_sendTransaction",
  params: [
    {
      from: accounts[0],
      to: "0x…",
      value: "0x0",
      // data, gas, etc. as needed
    },
  ],
});
```

## Switch chain

```javascript
await ethereum.request({
  method: "wallet_switchEthereumChain",
  params: [{ chainId: "0xe" }], // Flare
});
```

`wallet_addEthereumChain` and `wallet_switchEthereumChain` only work for networks Bifrost already supports and that are active in the user’s wallet. You cannot register arbitrary custom RPCs.

## Listen for changes

```javascript
ethereum.on("accountsChanged", (accounts) => {
  // [] if the user revoked access
});

ethereum.on("chainChanged", (chainIdHex) => {
  // e.g. "0xe"
});
```

## Next steps

* [Methods](/integrate/web3-injection/methods/): full RPC surface
* [Events](/integrate/web3-injection/events/): `accountsChanged`, `chainChanged`, …
* [Supported chains](/integrate/web3-injection/chains/): EVM networks available in the browser

## References

* [EIP-1193: Ethereum Provider JavaScript API](https://eips.ethereum.org/EIPS/eip-1193)
* [EIP-6963: Multi Injected Provider Discovery](https://eips.ethereum.org/EIPS/eip-6963)
