---
name: create-standard-games
description: Use when building, reviewing, or fixing standard single-player Sugar game code with @sugarcasino/sdk (coinflip, keno, limbo, plinko, range, soccer, wheel), including client.sugar.tx.createGameBet options, live stake limits, RTP or configurations, stake/cashStake/betCount/metadata, BetResultEvent decoding, or AI-generated code that selects coins manually, invents game builders, or routes standard games through MCP, SweetHouse, or PvP APIs.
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

This skill covers app code that imports `@sugarcasino/sdk` and builds standard single-player game transactions. If the app setup is missing, use `installation` first. For `@sugarcasino/mcp` tools, use `sugar-mcp`. Use the SDK public API; do not invent transaction builders or copy Move call internals into app code.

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
4. Build the transaction with `client.sugar.tx.createGameBet({ game, ...options })`. The SDK sources bet coins through Mysten `coinWithBalance` transaction arguments. Use the same option shape in frontend forms, backend handlers, and event decoding.
5. Serialize only if the wallet or transport layer needs bytes.
6. Decode `BetResultEvent` and its `gameDetails` with [event parsing](../event-parsing/references/events.md).

Game types come from `@sugarcasino/sdk/games`. Do not redefine game id unions unless the app already has a stricter UI type.

```ts
import { GAMES, type CoinSide, type Game, type StandardGame } from '@sugarcasino/sdk/games';
```

## Bet options

Every standard bet takes these fields plus the game-specific inputs in its reference:

- `owner: string`
- `coinType: string`
- `stake: number | bigint`
- `cashStake?: number | bigint`
- `betCount?: number | bigint`
- `metadata?: Record<string, string | number | boolean | bigint | Uint8Array | number[] | null | undefined>`
- `gasBudget?: number | bigint`
- `useGasCoin?: boolean`

`createGameBet` dispatches on `game` to the matching game builder and throws `RangeError` for an unsupported game id. Option types such as `CreateGameBetOptions` and `CoinflipTransactionOptions` from `@sugarcasino/sdk/games` describe exactly these inputs; do not add a `config` field. SDK-owned optional fields accept explicit `undefined`, including with `exactOptionalPropertyTypes`, and get the same defaults as when omitted.

- Use the connected wallet address as `owner` throughout the flow.
- Convert UI amounts to base-unit `bigint`. `stake`, `cashStake`, and `betCount` accept only a safe integer `number` or a `bigint` from `0` through `2^64 - 1`. Strings and other types throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`.
- `cashStake` defaults to the game stake. Pass `0` or `0n` explicitly to request a zero wallet contribution, excluding gas.
- `betCount` defaults to `1`. Before accepting a larger value, validate it against the maximum the game reference lists. Coinflip publishes none.
- Set `useGasCoin` only to override Mysten's default native SUI coin intent behavior. Do not pass coin object ids, split coins manually, or add custom bet coin callbacks.

### Metadata

Pass plain application values and let the SDK encode them:

- `Uint8Array` and `number[]` values are written as bytes.
- A string that is a full 32-byte Sui address (64 hex characters, with or without `0x`) is hex-decoded to its 32 address bytes.
- Every other value, including numbers, booleans, `bigint`, and short hex-looking strings such as `'42'` or `'0x10'`, is written as the UTF-8 text of `String(value)`.
- `null` and `undefined` entries are skipped.

Metadata stays generic `VecMap<string, vector<u8>>` data in events; decode it according to the app's own metadata contract.

## Live game parameters

Read parameters before presenting or validating live stake limits, RTP, or game inputs:

```ts
const parameters = await client.sugar.getGameParameters({ game, coinType });
```

- Generated Move float fields come back as JavaScript numbers.
- Results are cached for 30 minutes by default. Pass `ignoreCache: true` when a fresh on-chain read is needed.
- Every game publishes `min_stake` and `max_stake`. The game reference lists its other useful fields.
- For games with a `configId` (keno, plinko, soccer, wheel), take it from live `parameters.configs` and do not duplicate configuration constants in app code.
- Supported coin types and decimals come from `client.sugar.getConfig().coins`, not from game parameters.

## Gotchas

- Do not model standard games with PvP builders, SweetHouse builders, or MCP transaction tool names.
- `partner` and `referrer` are reserved metadata keys: the SDK ignores them with a console warning and writes the configured partner first. For partner attribution, configure [referrals](../referrals/SKILL.md) once at the extension level and leave it out of bet payloads.

## Implementation checklist

- The target game's reference was read.
- `stake`, `cashStake`, and `betCount` are base-unit `bigint` values or safe integers.
- A `betCount` above `1` is checked against the game's maximum.
- `owner` is the connected wallet address in every step.
- Bet metadata has no `partner` or `referrer` key.
- `BetResultEvent` is decoded with the event parsing helpers.
