# Event and numeric parsing specification

Use this specification when the task is about parsing Sugar events, decoding `BetResultEvent.game_details`, or safely converting raw generated Move numeric structs.

## Public imports

```ts
import {
	fromMoveFloat,
	fromMoveI64,
	isMoveFloat,
	isMoveI64,
	parseGameDetails,
	parseGameEvent,
	parseSugarEvent,
} from '@sugarcasino/sdk/utils';
```

## Game events

Use events from the Sui core API (`SuiClientTypes.Event`) or minimal event envelopes. `parseGameEvent(event, options?)` requires only `eventType` and `module`; `parseSugarEvent(event, options?)` accepts the same fields plus optional `bcs: Uint8Array`, and returns `null` when the bytes are absent. For a core bet result, keep its qualified game witness type argument in `eventType`, for example `core::BetResultEvent<0x…::coinflip::CoinFlip>`, so the SDK can identify the game. Unsupported game identifiers return `null` before decoding.

## Package allowlist

Both parsers match Sugar events by module and event name, and any Move package can reuse those names. When events come from transactions your application did not build, such as an event or transaction query, pass `{ packageIds }` with the Sugar package addresses that may define them: the core package and each game package you accept.

```ts
const decoded = parseSugarEvent(event, { packageIds: sugarPackageIds });
```

With `packageIds`:

- Events whose type comes from an unlisted package return `null`.
- The game is read from the event type alone; the reported `module` is ignored because the calling transaction chooses it.
- A `BetResultEvent` must be defined by the `core` module. Its game is the module of its game witness type argument, such as `coinflip::CoinFlip` or `limbo::Limbo`, and the witness package must also be listed.
- PvP Coinflip events must be defined by the `pvp_coinflip` module.

`client.sugar.getConfig().packageIds` contains only `nftV1` and any package ids you configured as overrides; game and core packages resolve through MVR names by default. Do not treat it as a complete allowlist. Supply the deployed Sugar package addresses your application trusts.

Without `packageIds`, only module and event names are checked: the game comes from the reported `module` or, for a core bet result, from the witness type argument.

Prefer `parseSugarEvent(event)` when the raw Sui event includes BCS bytes. It resolves the supported Sugar `game`, decodes the event payload, and includes decoded `gameDetails` for `BetResultEvent`.

```ts
const decoded = parseSugarEvent(event);
if (decoded && 'gameDetails' in decoded) {
	const result = {
		game: decoded.game,
		event: decoded.event.type,
		details: decoded.gameDetails,
	};
}
```

The normalized result is `{ game, event: { type, data } }`, with `gameDetails` only for `BetResultEvent`. Read the raw decoded fields from `decoded.event.data`; the top-level game details parser does not normalize Move float structs inside that data. Unsupported events or missing/non-`Uint8Array` BCS return `null`; malformed supported payloads can throw, so isolate failures per event when processing a mixed stream.

Use manual staged decoding when the app needs direct access to `BetResultEvent` data:

```ts
const parsed = parseGameEvent(event);
if (parsed?.event === 'BetResultEvent' && event.bcs instanceof Uint8Array) {
	const decoded = client.sugar.bcs.BetResultEvent.parse(event.bcs);
	const details = parseGameDetails({
		game: parsed.game,
		gameDetails: decoded.game_details,
	});
	const price = fromMoveFloat(decoded.adjusted_oracle_usd_coin_price);
}
```

`parseGameEvent(event)` returns `{ game, event }`. Do not use the older `gameId` or `eventName` field names. `parseGameDetails({ game, gameDetails })` decodes known detail keys and preserves on-chain key names.

Typed detail values must be exactly one canonical BCS value of the schema type. Unread trailing bytes or a non-canonical encoding, such as a `u8` detail of `[1, 2]`, throw `TypeError`; this applies to both `parseGameDetails` and `parseSugarEvent`. A `string` detail that is not exactly one BCS string is decoded as raw UTF-8, so `[1, 65, 66]` becomes `'\u0001AB'`.

`GameDetails<Game>` is a union of the supported games' detail shapes. Use `in` to check keys that are not shared by every game. For example, read the payout already decoded for a Keno bet:

```ts
const decoded = parseSugarEvent(event);
if (decoded && 'gameDetails' in decoded && decoded.game === 'keno') {
	const details = decoded.gameDetails;
	if ('payout_amount' in details) {
		const payout = details.payout_amount;
	}
}
```

Checking only `decoded.event.type` does not narrow the outer event union enough to access `decoded.gameDetails`.

Decoded details have a null prototype. Use `Object.hasOwn(details, key)` to check keys, including on `gameDetails` returned by `parseSugarEvent`. Unknown keys such as `__proto__` and `constructor` decode as strings. Iterate with `Object.entries()` and convert `bigint` values to decimal strings before JSON serialization; do not call inherited methods such as `details.hasOwnProperty()`.

For PvP Coinflip, use `client.sugar.bcs.PvPCoinflipGameCreatedEvent`, `PvPCoinflipGameResolvedEvent`, and `PvPCoinflipGameCancelledEvent` when direct event parsing is needed.

For SweetHouse redeem events, use `client.sugar.bcs.RedeemRequestCreatedEvent`; for referral claim events, use `client.sugar.bcs.ReferrerClaimCommissionBalanceEvent` or `client.sugar.bcs.ReferrerClaimLevelUpUsdRewardsEvent`. `parseSugarEvent` is for supported game events. Match the event type before choosing a generated helper.

## Raw Move numerics

`client.sugar.getGameParameters()` already converts generated Move float fields to JavaScript numbers. Use the guards only when raw generated BCS data comes from another path.

```ts
if (isMoveFloat(value)) {
	const number = fromMoveFloat(value);
}

if (isMoveI64(value)) {
	const number = fromMoveI64(value);
}
```

Known vector detail fields are decoded as arrays: for example, Keno `picks` and `drawn_numbers` are `number[]`, while `payout_amount` is `bigint` and `multiplier` is a JavaScript number. Unknown detail keys fall back to string decoding; they are not automatically interpreted as arbitrary numeric fields. Event `metadata` stays a raw vec-map of bytes and follows the application's own encoding contract.

Parsed `u64` and `u128` game detail values return `bigint` to preserve precision. Convert them to strings or decimal values when displaying them.
