---
name: passkey-wallet
description: Use when adding a self-custodial passkey wallet or passkey login to a Sui dApp with @sugarcasino/passkey-wallet, including registering it with dApp Kit, creating a wallet or connecting an existing passkey, signing and executing transactions, choosing the relying party ID, connecting an existing passkey with one prompt, saving the passkey's credential ID on a server, keeping the wallet after a disconnect, tuning the prompt timeout, or handling passkey errors. Use this whenever the user wants users to sign in or sign Sui transactions with Face ID, Touch ID, Windows Hello or a synced passkey instead of a browser extension wallet, even if they do not name the package.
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

`@sugarcasino/passkey-wallet` is a Wallet Standard wallet for any Sui dApp. Its account is a native Sui passkey ([SIP-9](https://github.com/sui-foundation/sips/blob/main/sips/sip-9.md)): the passkey itself signs every transaction, and no key exists in the page. A synced passkey opens the same wallet on every device. Browser only, in a secure context (`https://` or `localhost`).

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
| `webauthn.rpName` | Required | Name shown in the passkey prompts. |
| `webauthn.rpId` | Current hostname | Domain the passkeys are bound to. |
| `webauthn.promptTimeoutMs` | 60 seconds | How long a passkey prompt waits before failing with `PasskeyCancelledError`. Browsers may clamp it. |
| `onConnect` | None | Signs the app's message with the first prompt and picks the user's address. See [Open an existing passkey with one prompt](#open-an-existing-passkey-with-one-prompt). |
| `rememberOnDisconnect` | `false` | Keeps the wallet on this browser after a disconnect, so the next connect needs no prompt. |
| `wallet.name` | `Sign in with Passkey` | Name in wallet lists. dApp Kit reconnects a wallet by its name, so keep it stable. |
| `wallet.icon` | A person with a key | Icon in wallet lists, as a data URL. |

- The initializer registers the wallet with one dApp Kit client per network. Create dApp Kit once, outside React components.
- Without dApp Kit, call `registerPasskeyWallet({ clients, webauthn })` once. It returns the wallet and `unregister()`, which removes the wallet and stops following other tabs.

## Create and connect

| Action | Call | Passkey prompts |
| --- | --- | --- |
| New wallet | `await createPasskeyWallet({ wallet, label })` | 1 |
| Existing passkey, on a new browser or after a disconnect | `dAppKit.connectWallet({ wallet })` | 2, the first in the passkey picker. 1 when `onConnect` returns the address. 0 after a disconnect with `rememberOnDisconnect` |
| Reload the page | dApp Kit auto-connect | 0 |
| Sign | Any signing feature | 1 per signature |

```tsx
import { useDAppKit, useWallets } from '@mysten/dapp-kit-react';
import { createPasskeyWallet, isPasskeyWallet } from '@sugarcasino/passkey-wallet';

const dAppKit = useDAppKit();
const wallet = useWallets().find((uiWallet) => isPasskeyWallet(uiWallet));

async function createWallet(email: string) {
	await createPasskeyWallet({ wallet: wallet!, label: email });
	await dAppKit.connectWallet({ wallet: wallet! });
}

async function useExistingPasskey() {
	await dAppKit.connectWallet({ wallet: wallet! });
}
```

- `createPasskeyWallet()` returns the accounts and the new passkey's `credentialId`. Save it with the address on your server, so `onConnect` finds the address on another device.
- `label` names the passkey in the password manager, such as the user's email. It defaults to `webauthn.rpName`.
- The helpers accept a dApp Kit `UiWallet` or a Wallet Standard `Wallet`, such as the one `registerPasskeyWallet()` returns.
- `standard:connect` never creates a passkey. With no connected wallet it opens the wallet of the passkey the user picks, on a new browser too.
- A disconnect forgets the wallet on this browser unless `rememberOnDisconnect` is set, so offer both creating a wallet and using an existing passkey to a disconnected user.
- Each creation makes a new passkey and a new address. Each passkey opens its own wallet.
- Connections and disconnections follow across tabs.

### Open an existing passkey with one prompt

A passkey signature does not carry the public key. One signature leaves a few candidate addresses, and a second one with the same passkey identifies the right one. Pass `onConnect` to make the first prompt count. `sign(message)` asks for the passkey once and signs `message` as a Sui personal message, such as your server's sign-in challenge:

```ts
passkeyWalletInitializer({
	webauthn: { rpName: 'My App', rpId: 'app.example.com' },
	onConnect: async (sign) => {
		const challenge = await challengePromise; // requested before the click, such as when the dialog opened: Safari wants the prompt right after the click
		const { credentialId, candidates } = await sign(new TextEncoder().encode(challenge.message));
		// The candidate the server knows for this passkey, or one that sent a transaction, else null.
		return signIn(challenge, credentialId, candidates);
	},
});
```

- `sign()` returns `credentialId`, the base64 ID of the picked passkey, and `candidates`: each address with the signature serialized for it. Every candidate's signature verifies, so the signature alone does not tell which address is the user's.
- Recognize the address by something only its owner has: the address your server saved with `credentialId`, or a transaction it sent. Anyone can send coins to another candidate, so a balance proves nothing.
- A wrong address opens a wallet nobody holds the key to, and funds sent there are lost. Return `null` when unsure: the wallet then asks a second time, which always finds the right address.
- `sign()` works once per connect, because each call is a passkey prompt. Let `onConnect` return `null` instead of throwing when the lookup fails, because an error fails the connection.
- It also applies to the dApp Kit connect modal.

## Sign and execute

The wallet implements `sui:signPersonalMessage`, `sui:signTransaction` and `sui:signAndExecuteTransaction`. Use dApp Kit actions as with any wallet:

```ts
const { signature } = await dAppKit.signPersonalMessage({
	message: new TextEncoder().encode('Hi'),
});
const result = await dAppKit.signAndExecuteTransaction({ transaction });
// A transaction can execute and still fail on-chain without throwing.
if (result.$kind === 'FailedTransaction') {
	throw new Error(result.FailedTransaction.status.error?.message ?? 'Transaction failed.');
}
```

- Signatures are Sui passkey signatures. Verify them with `verifyPersonalMessageSignature()` or `verifyTransactionSignature()` from `@mysten/sui/verify`.
- Every signature asks for the passkey, and no option turns this off. Concurrent signatures queue, so each gets its own prompt. To ask less often, put several actions in one transaction.
- The chain must match one of the dApp Kit networks, or of the `clients` given to `registerPasskeyWallet()`.

## Errors

| Error | Cause | What to show |
| --- | --- | --- |
| `PasskeyCancelledError` | The prompt was closed, refused or timed out. The wallet stays connected. | A retry button. The next action asks for the passkey again. |
| `PasskeyNotConnectedError` | The account that signs is not the connected one, such as after a disconnect in another tab. | A connect button. |

```ts
import { PasskeyCancelledError, PasskeyNotConnectedError } from '@sugarcasino/passkey-wallet';

try {
	await dAppKit.signAndExecuteTransaction({ transaction });
} catch (error) {
	if (error instanceof PasskeyCancelledError) {
		showRetry();
	} else if (error instanceof PasskeyNotConnectedError) {
		showConnect();
	} else {
		throw error;
	}
}
```

- Both extend `PasskeyWalletError`, the base class of the errors a user can recover from. `instanceof` works even when npm or Yarn installs two copies of the package.
- `PasskeyCancelledError.cause` holds the browser's `NotAllowedError`.
- An empty `clients` list or an invalid `promptTimeoutMs` throws `RangeError` at registration, and a transaction for an unsupported chain throws it too. `createPasskeyWallet()` throws `TypeError` for a wallet that is not a passkey wallet.

## Relying party ID

- The browser only lets a page use an `rpId` equal to its domain or a parent domain. Another site cannot open your users' wallets.
- Every page under the `rpId` can ask the passkey to sign. Pick the narrowest domain that covers the app, such as `app.example.com` rather than `example.com`.
- Passkeys stay bound to the `rpId`. Changing it after launch locks users out of their wallets.
- Other origins and native apps get access only through `/.well-known/webauthn` (related origins) or app association files. List only origins you control.

## Gotchas

- A lost passkey that was not synced cannot be recovered. Tell users to keep it in a synced passkey manager.
- A script injected into the page can open a passkey prompt, which does not show what is signed. Keep a strict CSP.
- The passkey manager must support ES256 (P-256), as every major one does.
- `localhost` passkeys only work on `localhost`. Test production `rpId` behavior on the real domain.
- Do not store or log signatures as proof of login without verifying them for the address.

## Implementation checklist

- `rpId` is fixed and as narrow as the app allows.
- `passkeyWalletInitializer()` is in dApp Kit's `walletInitializers`, or `registerPasskeyWallet()` runs once with a client for every network the app uses.
- Both creating a wallet (`createPasskeyWallet()` then `dAppKit.connectWallet()`) and using an existing passkey (`dAppKit.connectWallet()`) are offered.
- `onConnect`, if set, returns only an address the app is sure of, else `null`.
- `PasskeyCancelledError` shows a retry, `PasskeyNotConnectedError` offers to connect, and other errors are reported or rethrown.
