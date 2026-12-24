---
name: create-standard-games
description: Use when building, reviewing, or fixing standard single-player Sugar game code with @sugarcasino/sdk (coinflip, keno, limbo, plinko, range, soccer, wheel), including client.sugar.tx.createGameBet options, live stake limits, RTP or configurations, stake/cashStake/betCount/metadata, play sessions (a session key that bets without a wallet prompt, through client.sugar.tx.playSession), BetResultEvent decoding, or AI-generated code that selects coins manually, invents game builders, or routes standard games through MCP, SweetHouse, or PvP APIs. Use this whenever app code places a single-player Sugar bet, shows live stake limits or wants fewer wallet prompts while playing, even if the user names only the game.
license: MIT
metadata:
  author: sugar
  short-description: Build standard Sugar game flows
  tags:
    - sugar
    - sui
    - sdk
    - standard-games
---

# Create standard Sugar games

## Default workflow

1. Confirm the game id and read its reference before designing fields, validation, or result display:
   - `coinflip`: [references/coinflip.md](references/coinflip.md)
   - `keno`: [references/keno.md](references/keno.md)
   - `limbo`: [references/limbo.md](references/limbo.md)
   - `plinko`: [references/plinko.md](references/plinko.md)
   - `range`: [references/range.md](references/range.md)
   - `soccer`: [references/soccer.md](references/soccer.md)
   - `wheel`: [references/wheel.md](references/wheel.md)
2. Confirm the client has the `sugar()` extension registered.
3. Read [live game parameters](#live-game-parameters) to validate inputs.
4. Build the transaction with `client.sugar.tx.createGameBet({ game, ...options })`. Use the same option shape in frontend forms, backend handlers, and event decoding.
5. To bet without a wallet prompt each time, read [references/play-sessions.md](references/play-sessions.md) and pass `session` to the same builder.
6. Serialize only if the wallet or transport layer needs bytes.
7. Decode `BetResultEvent` and its `gameDetails` with [event parsing](../event-parsing/references/events.md).

## Routing

- App setup missing: `installation` first.
- `@sugarcasino/mcp` tools: `sugar-mcp`.
- Partner attribution: [referrals](../referrals/SKILL.md).

## Game types

Import game types from `@sugarcasino/sdk/games`. Do not redefine game id unions unless the app already has a stricter UI type.

```ts
import { GAMES, type CoinSide, type Game, type StandardGame } from '@sugarcasino/sdk/games';
```

## Bet options

Every standard bet takes these fields plus the game-specific inputs in its reference.

Required:

- `owner: string`
- `coinType: string`
- `stake: number | bigint`

Optional:

- `cashStake?: number | bigint`
- `betCount?: number | bigint`
- `metadata?: Record<string, string | number | boolean | bigint | Uint8Array | number[] | null | undefined>`
- `gasBudget?: number | bigint`
- `useGasCoin?: boolean`
- `session?: PlaySessionBetOptions`, for [play sessions](references/play-sessions.md)

Rules:

- Option types such as `CreateGameBetOptions` and `CoinflipTransactionOptions` from `@sugarcasino/sdk/games` describe exactly these inputs. Do not add a `config` field.
- Use the connected wallet address as `owner` throughout the flow.
- Convert UI amounts to base-unit `bigint`.
- `stake`, `cashStake`, and `betCount` accept only a safe integer `number` or a `bigint` from `0` through `2^64 - 1`.
- `cashStake` defaults to the game stake. Pass `0` or `0n` explicitly to request a zero wallet contribution, excluding gas.
- `betCount` defaults to `1`. Before accepting a larger value, validate it against the maximum the game reference lists. Coinflip publishes none.
- The SDK sources bet coins through Mysten coin intents, from both coin objects and the address balance. Set `useGasCoin: false` when a sponsor pays the gas and the transaction spends native SUI: the gas coin belongs to the sponsor. Otherwise omit it.
- Do not pass coin object ids, split coins manually, or add custom bet coin callbacks.

Errors:

| Condition                                                                      | Error        |
| ------------------------------------------------------------------------------ | ------------ |
| Unsupported `game` id (`createGameBet` dispatches on `game` to a game builder) | `RangeError` |
| `stake`, `cashStake`, or `betCount` is a string or other non-number type       | `TypeError`  |
| `stake`, `cashStake`, or `betCount` is fractional, unsafe, negative, or larger | `RangeError` |

### Metadata

Pass plain application values and let the SDK encode them:

- `Uint8Array` and `number[]` values are written as bytes.
- A string that is a full 32-byte Sui address (64 hex characters, with or without `0x`) is hex-decoded to its 32 address bytes.
- Every other value, including numbers, booleans, `bigint`, and short hex-looking strings such as `'42'` or `'0x10'`, is written as the UTF-8 text of `String(value)`.
- `null` and `undefined` entries are skipped.
- `partner` and `referrer` are reserved keys. The SDK ignores them with a console warning and writes the configured partner first. Configure partner attribution once at the extension level and leave it out of bet payloads.

Metadata stays generic `VecMap<string, vector<u8>>` data in events. Decode it according to the app's own metadata contract.

## Live game parameters

Read parameters before presenting or validating live stake limits, RTP, or game inputs:

```ts
const parameters = await client.sugar.getGameParameters({ game, coinType });
```

- Move float fields (multipliers, Keno `paytable`, `min_rtp` and `max_rtp`) come back as JavaScript numbers: use them without `fromMoveFloat`. `u64` fields, such as `min_stake`, come back as decimal strings: convert them with `BigInt`.
- Pass `ignoreCache: true` when a fresh on-chain read is needed.
- Every game publishes `min_stake` and `max_stake`. The game reference lists its other useful fields.
- For games with a `configId` (keno, plinko, soccer, wheel), take it from live `parameters.configs`. Each `configs.contents` entry is `{ key, value }`: `key` is the `configId`, and `value` holds the config's own `min_stake`, `max_stake` and `is_playable`. Offer only playable configs. Do not duplicate configuration constants in app code.
- Take supported coin types and decimals from `client.sugar.getConfig().coins`, not from game parameters.

## Bet results

Decode results with the `@sugarcasino/sdk/utils` helpers. [Event parsing](../event-parsing/references/events.md) has the full return shapes and error cases.

```ts
import {
	fromMoveFloat,
	parseGameDetails,
	parseGameEvent,
	parseSugarEvent,
} from '@sugarcasino/sdk/utils';

// One call: game, raw fields in decoded.event.data, and decoded gameDetails.
const decoded = parseSugarEvent({ event });

// Staged, when the app needs BetResultEvent fields such as the oracle price.
const parsed = parseGameEvent({ event });
if (parsed?.event === 'BetResultEvent' && event.bcs instanceof Uint8Array) {
	const result = client.sugar.bcs.BetResultEvent.parse(event.bcs);
	const details = parseGameDetails({ game: parsed.game, gameDetails: result.game_details });
	const price = fromMoveFloat(result.adjusted_oracle_usd_coin_price);
}
```

- `parseSugarEvent` returns `null` without BCS bytes, so read events with BCS included.
- `adjusted_oracle_usd_coin_price` is a raw Move float in the event: convert it with `fromMoveFloat`.

## Gotchas

- Use the SDK public API. Do not invent transaction builders or copy Move call internals into app code.
- A session bet is a normal `createGameBet` call with `session`. Do not move the player's funds to an app-held wallet to avoid prompts.
- Do not model standard games with PvP builders, SweetHouse builders, or MCP transaction tool names.
- A transaction can execute and still fail on-chain without throwing. Check `result.$kind === 'FailedTransaction'` before showing success. The reason is in `result.FailedTransaction.status.error?.message`.

## Implementation checklist

- The target game's reference was read.
- `stake`, `cashStake`, and `betCount` are base-unit `bigint` values or safe integers.
- A `betCount` above `1` is checked against the game's maximum.
- `owner` is the connected wallet address in every step.
- Bet metadata has no `partner` or `referrer` key.
- If the app uses play sessions, the player sees the stake limit and expiry, and can pause and close the session.
- `BetResultEvent` is decoded with the event parsing helpers.
