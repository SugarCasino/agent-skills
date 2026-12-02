---
name: create-standard-games
description: Build, scaffold, review, or fix standard single-player Sugar game flows using @sugarcasino/sdk. Use when creating coinflip, keno, limbo, plinko, range, soccer, or wheel bet transactions; reading live stake limits, RTP, or game configurations; mapping UI inputs to client.sugar.tx.createGameBet; handling stake/cashStake/betCount/metadata; decoding BetResultEvent; or correcting AI-generated code that manually selects coins, invents game builders, or misroutes standard games through MCP, SweetHouse, or PvP APIs.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Build standard Sugar game flows
  tags:
    - sugar
    - sui
    - sdk
    - standard-games
---

# Create standard Sugar games

Use this skill for application code that imports `@sugarcasino/sdk` and builds standard single-player game transactions. If the app setup is missing, use `installation` first. If the user is using `@sugarcasino/mcp` tools, use `sugar-mcp` instead.

Use the SDK public API. Do not invent transaction builders or hand-copy Move call internals into app code.

## Default workflow

1. Confirm the target game id and read that game's reference before designing fields, validation, or result display.
2. Confirm the client has the `sugar()` extension registered.
3. Build the transaction with `client.sugar.tx.createGameBet({ game, ...options })`.
4. Let the SDK source bet coins through Mysten `coinWithBalance` transaction arguments.
5. Serialize only if the wallet or transport layer needs bytes.
6. For result display, read [event parsing](../event-parsing/references/events.md).

## Imports and types

Use game types from `@sugarcasino/sdk/games`:

```ts
import { GAMES, type CoinSide, type Game, type StandardGame } from '@sugarcasino/sdk/games';
```

Do not redefine game id unions unless the local app already has a stricter UI type.

## Shared options

SDK-owned optional bet fields accept explicit `undefined`, including with `exactOptionalPropertyTypes`; the SDK applies the same defaults as when those fields are omitted.

Every standard bet uses:

- `owner: string`
- `coinType: string`
- `stake: number | bigint`
- `cashStake?: number | bigint`
- `betCount?: number | bigint`
- `metadata?: Record<string, string | number | boolean | bigint | Uint8Array | number[] | null | undefined>`
- `gasBudget?: number | bigint`
- `useGasCoin?: boolean`

`createGameBet` dispatches on `game` to the matching game builder and throws `RangeError` for an unsupported game id. Option types such as `CreateGameBetOptions` and `CoinflipTransactionOptions` from `@sugarcasino/sdk/games` describe exactly these inputs; do not add a `config` field.

Set `useGasCoin` only when the app needs to override Mysten's default native SUI coin intent behavior. Do not pass coin object ids, split coins manually, or add custom bet coin callbacks.

For partner attribution, use [referrals](../referrals/SKILL.md); configure it once at the extension level and omit it from bet payloads.

## Game inputs

Read the selected game reference for required inputs, live parameter fields, transaction examples, and decoded result details:

- `coinflip`: read [references/coinflip.md](references/coinflip.md).
- `keno`: read [references/keno.md](references/keno.md).
- `limbo`: read [references/limbo.md](references/limbo.md).
- `plinko`: read [references/plinko.md](references/plinko.md).
- `range`: read [references/range.md](references/range.md).
- `soccer`: read [references/soccer.md](references/soccer.md).
- `wheel`: read [references/wheel.md](references/wheel.md).

## Live game parameters

Read `client.sugar.getGameParameters({ game, coinType })` before presenting or validating live stake limits, RTP, or game inputs. The SDK returns generated Move float fields as JavaScript numbers and caches results for 30 minutes by default; pass `ignoreCache: true` when a fresh on-chain read is needed. `coinType` comes from `client.sugar.getConfig().coins`, not game parameters.

## Event decoding

For `BetResultEvent` parsing and decoded `gameDetails` behavior, read [event parsing](../event-parsing/references/events.md).

## Gotchas

- Do not model standard games with PvP builders, SweetHouse builders, or MCP transaction tool names.
- For partner attribution, follow [referrals](../referrals/SKILL.md); do not set `metadata.partner` or `metadata.referrer`.
- `cashStake` defaults to the game stake. Pass `0` or `0n` explicitly to request a zero wallet contribution, excluding gas.
- `betCount` defaults to `1`; before accepting a larger value, validate against the current game parameters when that game publishes a maximum: Keno, Limbo, and Range `max_number_of_games`, Plinko `max_number_of_balls`, Soccer `max_number_of_shots`, and Wheel `max_number_of_spins`.
- Pass plain application values in `metadata`; let the SDK encode them. `Uint8Array` and `number[]` values are written as bytes. A string that is a full 32-byte Sui address (64 hex characters, with or without `0x`) is hex-decoded to its 32 address bytes. Every other value, including numbers, booleans, `bigint`, and short hex-looking strings such as `'42'` or `'0x10'`, is written as the UTF-8 text of `String(value)`. `null` and `undefined` entries are skipped.
- `partner` and `referrer` are reserved metadata keys. The SDK ignores them with a console warning and writes the configured partner first.
- For range, do not pre-scale points in app code. With the default scale `1_000_000`, valid UI values are `0` to `100`. Limbo and Range validate their scaled inputs and throw `RangeError` before building; see their references.
- Convert UI amounts to base-unit `bigint`. `stake`, `cashStake`, and `betCount` accept only a safe integer `number` or a `bigint` from `0` through `2^64 - 1`. Strings and other types throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`.
- Use the connected wallet address as `owner` throughout the flow.
- Use `client.sugar.getConfig().coins` when the UI needs supported coin types and decimals.
- Metadata remains generic `VecMap<string, vector<u8>>` data in events; decode it according to the app's own metadata contract.

## Implementation checklist

1. Confirm the target standard game id.
2. Verify the base client already has `sugar()` configured.
3. Build the transaction with `createGameBet`.
4. Serialize only if the surrounding wallet or transport path needs bytes.
5. Decode `BetResultEvent` with [event parsing](../event-parsing/references/events.md).
6. Use the same game-specific option shape in frontend forms, backend handlers, and event decoding.
