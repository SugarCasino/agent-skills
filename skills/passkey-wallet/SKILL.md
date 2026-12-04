---
name: passkey-wallet
description: Use when adding a self-custodial passkey wallet or passkey login to a Sui dApp with @sugarcasino/passkey-wallet, including registering it with dApp Kit, creating a wallet or connecting an existing passkey, signing and executing transactions, choosing the relying party ID, tuning session length or prompt timeout, or handling passkey errors. Use this whenever the user wants users to sign in or sign Sui transactions with Face ID, Touch ID, Windows Hello or a synced passkey instead of a browser extension wallet, even if they do not name the package.
license: MIT
metadata:
  author: sugar
  short-description: Add a passkey wallet to a Sui dApp
  tags:
    - sugar
    - sui
    - wallet
    - passkey
    - webauthn
---

# Passkey wallet

`@sugarcasino/passkey-wallet` is a Wallet Standard wallet for any Sui dApp. Its secp256r1 key is derived from a passkey with the WebAuthn PRF extension, so a synced passkey opens the same wallet on every device. Browser only, in a secure context (`https://` or `localhost`).

## Default workflow

1. Choose the relying party ID before users hold funds, as described in [Relying party ID](#relying-party-id).
2. Add `passkeyWalletInitializer()` to dApp Kit's `walletInitializers`, as described in [Setup](#setup).
3. Offer `createPasskeyWallet()` then `dAppKit.connectWallet()` for new users, and `dAppKit.connectWallet()` alone for existing passkeys.
4. Sign and execute through dApp Kit like any other wallet.
5. Handle the [errors](#errors) a user can recover from.

## Setup

```bash
npm install @sugarcasino/passkey-wallet@beta @mysten/sui @mysten/dapp-kit-react
```

```ts
import { createDAppKit } from '@mysten/dapp-kit-react';
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { passkeyWalletInitializer } from '@sugarcasino/passkey-wallet';

const GRPC_URLS = {
	mainnet: 'https://fullnode.mainnet.sui.io:443',
	testnet: 'https://fullnode.testnet.sui.io:443',
};

export const dAppKit = createDAppKit({
	networks: ['mainnet', 'testnet'],
	createClient: (network) => new SuiGrpcClient({ network, baseUrl: GRPC_URLS[network] }),
	walletInitializers: [
		passkeyWalletInitializer({ webauthn: { rpName: 'My App', rpId: 'app.example.com' } }),
	],
});
```

| Option | Default | Meaning |
| --- | --- | --- |
| `sessionDurationMs` | `0` | How long signatures need no prompt after an unlock, even after a reload. `0` keeps no session: every signature asks for the passkey. |
| `webauthn.rpName` | Required | Name shown in the passkey prompts. |
| `webauthn.rpId` | Current hostname | Domain the passkeys are bound to. |
| `webauthn.promptTimeoutMs` | 60 seconds | How long a passkey prompt waits before failing with `PasskeyCancelledError`. Browsers may clamp it. |
| `wallet.name` | `Passkey` | Name in wallet lists. dApp Kit reconnects a wallet by its name, so keep it stable. |
| `wallet.icon` | A person with a key | Icon in wallet lists, as a data URL. |

- The initializer registers the wallet with one dApp Kit client per network. Create dApp Kit once, outside React components.
- Without dApp Kit, call `registerPasskeyWallet({ clients, webauthn })` once. It returns the wallet and `unregister()`, which removes the wallet and stops following other tabs.
- App-wide options are flat, WebAuthn options go in `webauthn` and wallet-list appearance goes in `wallet`.

## Create and connect

| Action | Call | Passkey prompts |
| --- | --- | --- |
| New wallet | `await createPasskeyWallet(wallet, { label })` | 1 (2 if the authenticator cannot evaluate PRF at creation) |
| Existing passkey, on a new browser or after a disconnect | `dAppKit.connectWallet({ wallet })` | 1, in the passkey picker |
| Reload the page | dApp Kit auto-connect | 0 |
| Sign | Any signing feature | 1 per signature by default. With `sessionDurationMs`, 0 while the session is valid, else 1 |

```tsx
import { useDAppKit, useWallets } from '@mysten/dapp-kit-react';
import { createPasskeyWallet, isPasskeyWallet } from '@sugarcasino/passkey-wallet';

const dAppKit = useDAppKit();
const wallet = useWallets().find((uiWallet) => isPasskeyWallet(uiWallet));

async function createWallet(email: string) {
	await createPasskeyWallet(wallet!, { label: email });
	await dAppKit.connectWallet({ wallet: wallet! });
}

async function useExistingPasskey() {
	await dAppKit.connectWallet({ wallet: wallet! });
}
```

- `label` names the passkey in the password manager, such as the user's email. It defaults to `webauthn.rpName`.
- The helpers accept a dApp Kit `UiWallet` or a Wallet Standard `Wallet`, such as the one `registerPasskeyWallet()` returns.
- `standard:connect` never creates a passkey. With no connected wallet it opens the wallet of the passkey the user picks, on a new browser too.
- A disconnect ends the session and forgets the wallet on this browser, so offer both creating a wallet and using an existing passkey to a disconnected user.
- Each creation makes a new passkey and a new address. Each passkey opens its own wallet.
- Connections and disconnections follow across tabs.

## Sign and execute

The wallet implements `sui:signPersonalMessage`, `sui:signTransaction` and `sui:signAndExecuteTransaction`. Use dApp Kit actions as with any wallet:

```ts
const { signature } = await dAppKit.signPersonalMessage({
	message: new TextEncoder().encode('Hi'),
});
const result = await dAppKit.signAndExecuteTransaction({ transaction });
```

- Signatures are standard secp256r1 Sui signatures. Verify them with `verifyPersonalMessageSignature()` or `verifyTransactionSignature()` from `@mysten/sui/verify`.
- With a session, concurrent signatures share one passkey prompt. Without one, they queue and each gets its own prompt.
- The chain must match one of the dApp Kit networks, or of the `clients` given to `registerPasskeyWallet()`.

## Errors

| Error | Cause | What to show |
| --- | --- | --- |
| `PasskeyCancelledError` | The prompt was closed, refused or timed out. The wallet stays connected but locked. | A retry button. The next action asks for the passkey again. |
| `PasskeyPrfUnsupportedError` | The passkey manager does not support the PRF extension. | Suggest iCloud Keychain, Google Password Manager or another passkey manager. |
| `PasskeyWalletMismatchError` | The chosen passkey opens another wallet than the connected one. | Ask for the passkey of the connected wallet, or disconnect. |

```ts
import { PasskeyCancelledError, PasskeyWalletError } from '@sugarcasino/passkey-wallet';

try {
	await dAppKit.signAndExecuteTransaction({ transaction });
} catch (error) {
	if (error instanceof PasskeyCancelledError) {
		showRetry();
	} else if (error instanceof PasskeyWalletError) {
		showMessage(error.message);
	} else {
		throw error;
	}
}
```

- All three extend `PasskeyWalletError`. `instanceof` works even when npm or Yarn installs two copies of the package.
- `PasskeyCancelledError.cause` holds the browser's `NotAllowedError`.
- Invalid options throw a plain `Error` at registration.

## Relying party ID

- The browser only lets a page use an `rpId` equal to its domain or a parent domain. Another site cannot open your users' wallets.
- Every page under the `rpId` can: the derivation inputs are public. Pick the narrowest domain that covers the app, such as `app.example.com` rather than `example.com`.
- Passkeys stay bound to the `rpId`. Changing it after launch locks users out of their wallets.
- Other origins and native apps get access only through `/.well-known/webauthn` (related origins) or app association files. List only origins you control.

## Gotchas

- A lost passkey that was not synced cannot be recovered. Tell users to keep it in a synced passkey manager.
- A script injected into the page can sign while a session is active, as with a zkLogin session key. Without a session it can still open a passkey prompt, which does not show what is signed. Keep a strict CSP.
- `localhost` passkeys only work on `localhost`. Test production `rpId` behavior on the real domain.
- Do not store or log signatures as proof of login without verifying them for the address.

## Implementation checklist

- `rpId` is fixed and as narrow as the app allows.
- `passkeyWalletInitializer()` is in dApp Kit's `walletInitializers`, or `registerPasskeyWallet()` runs once with a client for every network the app uses.
- Both creating a wallet (`createPasskeyWallet()` then `dAppKit.connectWallet()`) and using an existing passkey (`dAppKit.connectWallet()`) are offered.
- `PasskeyCancelledError` shows a retry, and other `PasskeyWalletError` subclasses show their message.
