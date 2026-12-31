# Event and numeric parsing

## Public imports

```ts
import {
	fromMoveFloat,
	fromMoveI64,
	isMoveFloat,
	isMoveI64,
	parseBetResultGame,
	parseGameDetails,
	parseGameEvent,
	parseSugarEvent,
} from '@sugarcasino/sdk/utils';
```

## Event input

Pass events from the Sui core API (`SuiClientTypes.Event`) or minimal event envelopes.

| Function                                  | Required `event` fields | Optional `event` fields |
| ----------------------------------------- | ----------------------- | ----------------------- |
| `parseGameEvent({ event, packageIds? })`  | `eventType`, `module`   | none                    |
| `parseSugarEvent({ event, packageIds? })` | `eventType`, `module`   | `bcs: Uint8Array`       |

- `parseSugarEvent` returns `null` when the BCS bytes are absent or not a `Uint8Array`.
- For a core bet result, keep the qualified game witness type argument in `eventType`, for example `core::BetResultEvent<0x…::coinflip::CoinFlip>`, so the SDK can identify the game.
- Unsupported game identifiers return `null` before decoding.

## Package allowlist

Both parsers match Sugar events by module and event name, and any Move package can reuse those names.

- When events come from transactions your application did not build, such as an event or transaction query, pass `packageIds` with the Sugar package addresses that may define them: the core package and each game package you accept.

```ts
const decoded = parseSugarEvent({ event, packageIds: sugarPackageIds });
```

With `packageIds`:

- Events whose type comes from an unlisted package return `null`.
- The game is read from the event type alone. The reported `module` is ignored because the calling transaction chooses it.
- A `BetResultEvent` must be defined by the `core` module. Its game is the module of its game witness type argument, such as `coinflip::CoinFlip` or `limbo::Limbo`, and the witness package must also be listed.
- PvP Coinflip events must be defined by the `pvp_coinflip` module.

Without `packageIds`:

- Only module and event names are checked.
- The game comes from the reported `module` or, for a core bet result, from the witness type argument.

Do not use `client.sugar.getConfig().packageIds` as the allowlist. It holds only `nftV1`, `playSession` and any package ids you configured as overrides; game and core packages resolve through MVR names by default. Supply the deployed Sugar package addresses your application trusts.

## One-call decoding

`parseSugarEvent` resolves the supported Sugar `game`, decodes the event payload, and adds decoded `gameDetails` for `BetResultEvent`.

```ts
import type { SuiClientTypes } from '@mysten/sui/client';

function readSugarEvent(event: SuiClientTypes.Event) {
	const decoded = parseSugarEvent({ event });
	if (decoded && 'gameDetails' in decoded) {
		return {
			game: decoded.game,
			event: decoded.event.type,
			details: decoded.gameDetails,
		};
	}
	return null;
}
```

Return shape: `{ game, event: { type, data } }`, plus `gameDetails` only for `BetResultEvent`.

- Raw decoded fields are in `decoded.event.data`. The game details parser does not normalize Move float structs inside that data.
- Malformed supported payloads can throw.

## Staged decoding

Use this when the app needs direct access to `BetResultEvent` data:

```ts
const parsed = parseGameEvent({ event });
if (parsed?.event === 'BetResultEvent' && event.bcs instanceof Uint8Array) {
	const decoded = client.sugar.bcs.BetResultEvent.parse(event.bcs);
	const details = parseGameDetails({
		game: parsed.game,
		gameDetails: decoded.game_details,
	});
	const price = fromMoveFloat(decoded.adjusted_oracle_usd_coin_price);
}
```

- `parseGameEvent({ event })` returns `{ game, event }`.
- `parseGameDetails({ game, gameDetails })` decodes known detail keys and keeps the on-chain key names. An unsupported `game` throws `RangeError`.

## Game details

Decoded value types:

- Known vector detail fields decode as arrays.
- Keno: `picks` and `drawn_numbers` are `number[]`, `payout_amount` is `bigint`, and `multiplier` is a JavaScript number.
- Unknown detail keys fall back to string decoding and are not automatically interpreted as numeric fields.
- Event `metadata` stays a raw vec-map of bytes that follows the application's own encoding contract.

Encoding errors:

- Each typed detail value must be exactly one canonical BCS value of its schema type.
- Unread trailing bytes or a non-canonical encoding, such as a `u8` detail of `[1, 2]` -> `TypeError` in both `parseGameDetails` and `parseSugarEvent`.
- A `string` detail that is not exactly one BCS string -> decoded as raw UTF-8, so `[1, 65, 66]` becomes `'\u0001AB'`.

Type narrowing:

- `GameDetails<Game>` is a union of the supported games' detail shapes. Use `in` for keys that not every game shares.
- Checking only `decoded.event.type` does not narrow the outer event union enough to reach `decoded.gameDetails`.

Example, reading the payout of a Keno bet:

```ts
const decoded = parseSugarEvent({ event });
if (decoded && 'gameDetails' in decoded && decoded.game === 'keno') {
	const details = decoded.gameDetails;
	if ('payout_amount' in details) {
		const payout = details.payout_amount;
	}
}
```

Null-prototype objects:

- Decoded details have a null prototype. Check keys with `Object.hasOwn(details, key)`, including on `gameDetails` from `parseSugarEvent`.
- Do not call inherited methods such as `details.hasOwnProperty()`.
- Unknown keys such as `__proto__` and `constructor` decode as strings.
- Iterate with `Object.entries()`.
- Convert `bigint` values to decimal strings before JSON serialization.

## Other events

`parseSugarEvent` handles supported game events only. Match the event type first, then pick the generated helper:

| Event source | Generated helper |
| --- | --- |
| PvP Coinflip, for direct parsing | `client.sugar.bcs.PvPCoinflipGameCreatedEvent`, `PvPCoinflipGameResolvedEvent`, `PvPCoinflipGameCancelledEvent` |
| SweetHouse redeem | `client.sugar.bcs.RedeemRequestCreatedEvent` |
| Referral claims | `client.sugar.bcs.ReferrerClaimCommissionBalanceEvent` or `client.sugar.bcs.ReferrerClaimLevelUpUsdRewardsEvent` |

## Raw Move numerics

Guard an unknown generated value before converting it:

```ts
if (isMoveFloat(value)) {
	const number = fromMoveFloat(value);
}

if (isMoveI64(value)) {
	const number = fromMoveI64(value);
}
```

`fromMoveI64` throws `TypeError` when `bits` is not an unsigned integer string.
