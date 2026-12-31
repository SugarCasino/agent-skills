# Play sessions

A play session lets a key held by the app (the session key) place standard game bets without a wallet prompt. The player's wallet (the owner) signs one opening, which gives the session key one native Sui allowance per coin. Each bet draws its stake from the owner's address balance through that allowance, and the game pays the owner. The session key only holds SUI for gas.

PvP Coinflip and SweetHouse have no play session support.

## Network support

Play sessions have default ids on testnet only. On mainnet `packageIds.playSession` and `objectIds.playSessionRegistry` are empty strings: do not offer sessions there unless the app configures both through `sugar({ config })`.

Session bets call the game's `play_with_session`, which exists only in game package versions upgraded for play sessions.

## Who signs what

| Action                | Builder under `client.sugar.tx`   | Signer         |
| --------------------- | --------------------------------- | -------------- |
| Open                  | `playSession.open`                | Owner's wallet |
| Bet                   | `createGameBet({ ..., session })` | Session key    |
| Pause, refund the gas | `playSession.end`                 | Session key    |
| Pause                 | `playSession.pause`               | Owner's wallet |
| Resume                | `playSession.resume`              | Owner's wallet |
| Close for good        | `playSession.revoke`              | Owner's wallet |

## Open

Keep one session per owner and device. If the device already has a live or paused session, resume or close it instead of opening another.

In a browser, use a non-extractable WebCrypto key and store it in IndexedDB before the wallet signs, so an approved session never loses its key:

```ts
import { WebCryptoSigner } from '@mysten/webcrypto-signer';
import { set } from 'idb-keyval';

const sessionKey = await WebCryptoSigner.generate({ extractable: false });
const session = sessionKey.toSuiAddress();
await set(session, sessionKey.export()); // Later: WebCryptoSigner.import(await get(session))

// Only expired allowances: other devices keep their live and paused sessions.
const expired = (await client.sugar.getPlaySessionAllowances({ owner })).filter(
	(allowance) => allowance.status === 'expired',
);

const { coinType } = client.sugar.getConfig().coins.sui;
const openTx = client.sugar.tx.playSession.open({
	owner,
	session,
	coins: [{ coinType, stakeLimit: 10_000_000_000n, deposit: 2_000_000_000n }],
	expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
	gasFloat: 500_000_000n,
	revoke: expired,
});
// Sign and execute openTx with the owner's wallet, then wait for the transaction.
```

| Option | Default | Rules |
| --- | --- | --- |
| `coins` | Required | One entry per configured coin type, each once. |
| `coins[].stakeLimit` | No limit | Most the session may stake in the coin over its life, in base units, above 0. Show it to the player. |
| `coins[].deposit` | Every coin object of the type | Makes sure the owner's address balance holds at least this amount. The default keeps the gas budget and `gasFloat` in SUI coins. `0` moves nothing. |
| `expiresAtMs` | 30 days from now | In the future, at most 90 days ahead. |
| `gasFloat` | None | SUI sent to the session key for gas, in MIST. Without any SUI the key cannot bet. |
| `revoke` | None | Earlier allowances to delete in the same transaction. |
| `metadata` | None | Pairs pinned to every bet of the session. See [Metadata](#metadata). |
| `allowanceName` | Session address and a random suffix | Leave it out. A custom name starts with the normalized session address without `0x`, fits in 128 bytes and is unique to each opening. |

Session stakes draw only from the owner's address balance, not from coin objects. If it runs low, the owner must add to it before more bets.

## Find and bet

`getPlaySession` needs only the owner and the session key's address, so use the same call after the opening and after a page reload:

```ts
const found = await client.sugar.getPlaySession({ owner, session });
const allowance = found?.allowances.find((item) => item.coinType === coinType);
if (found == null || allowance?.status !== 'active') {
	throw new Error('No running play session for this coin.');
}

const betTx = client.sugar.tx.createGameBet({
	game: 'coinflip',
	owner,
	coinType,
	stake: 1_000_000_000n,
	side: 'tails',
	session: { address: session, termsId: found.termsId, allowances: found.allowances },
});
const result = await sessionKey.signAndExecuteTransaction({ transaction: betTx, client });
// A bet can execute and still fail on-chain without throwing.
if (result.$kind === 'FailedTransaction') {
	throw new Error(result.FailedTransaction.status.error?.message ?? 'Transaction failed.');
}
```

- `owner` stays the player. The SDK sets the session key as the sender.
- `cashStake` cannot exceed `stake`. `cashStake: 0` makes a bet paid only by the owner's free bet.
- `useGasCoin` does not apply.
- Keep the default `gasBudget`. A winning round costs more gas than a losing one, so a low budget lets losses land while wins fail.

`getPlaySession` returns `null` once the session is revoked, and still returns a paused or expired one. When the key opened several sessions, it returns the active one first, then a paused one. `getPlaySessionAllowances({ owner })` lists the allowances of all the owner's sessions; those of one opening share an `openingDigest`. Both reject when a read fails, so do not treat an error as a closed session.

| `allowance.status` | Meaning | Offer |
| --- | --- | --- |
| `active` | The session key can stake. | Bet, pause, close |
| `paused` | The key is suspended. `spender` is `null`. | Resume, close |
| `limit-reached` | `spent` reached `stakeLimit`. | Close, then open a new session |
| `expired` | Past the expiry, or less than one minute before it. | Close, then open a new session |

`expired` wins over `limit-reached`, which wins over `paused`.

## Metadata

- Configure `sugar({ partner })` before the opening. The opening pins the partner for every bet, and a session bet cannot add it afterwards.
- `open` pins at most 8 pairs including the partner. Keys are 1 to 64 of `a-z`, `0-9` and `_`. `play_session` is reserved: every session bet carries `play_session = "1"`.
- A bet can add `metadata` of its own, but only with keys the on-chain session registry allows. Any other key aborts the bet.
- Every value, pinned or not, fits in 64 encoded bytes.

## Pause, resume and close

```ts
// Session key, no wallet prompt: pauses the allowances the key still holds.
const endTx = client.sugar.tx.playSession.end({
	session,
	termsId: found.termsId,
	allowances: found.allowances.filter(({ spender }) => spender != null),
});

// Owner's wallet: only paused allowances can be resumed.
const resumeTx = client.sugar.tx.playSession.resume({
	owner,
	termsId: found.termsId,
	allowances: found.allowances.filter(({ status }) => status === 'paused'),
});

// Owner's wallet: closes the session for good.
const revokeTx = client.sugar.tx.playSession.revoke({ owner, allowances: found.allowances });

// Session key, once the session is closed: sends its remaining SUI back to the owner.
const refundTx = client.sugar.tx.playSession.end({
	session,
	termsId: found.termsId,
	allowances: [],
	refund: { owner },
});
```

- Before `resume`, read `(await client.core.getAddressAliases({ address: session })).addressAliases.enabled`. When it is `true`, another key may sign for the session address: close the session and open one with a new key.
- `refund` without `amount` sends all of the key's SUI except the gas budget, 0.02 SUI by default.
- `revoke` cannot return the SUI left on the session key. Delete the key only after the refund succeeded and `getPlaySession` returns `null`.
- The owner can revoke from any device with the wallet alone, so list the sessions of other devices with a close button.

## Errors

| Condition | Error |
| --- | --- |
| Expiry in the past or more than 90 days ahead, stake limit of 0, coin outside the configured coins, invalid `allowanceName` | `RangeError` |
| More than 8 pinned pairs, or a metadata value above 64 bytes | `RangeError` |
| `cashStake` above `stake` in a session bet | `RangeError` |
| No coin or a repeated coin in `coins`, invalid or reserved pinned key | `TypeError` |
| The session has no allowance for the bet's coin type | `RangeError` |
