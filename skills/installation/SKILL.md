---
name: installation
description: Set up, scaffold, or fix the base @sugarcasino/sdk integration for Sugar apps on Sui. Use when installing the Sugar SDK with the current Mysten Sui TypeScript SDK, wiring the sugar() Sui client extension, configuring networks, NFT V1 package id, object ids or coin metadata, serializing transactions, reading SDK config or live game parameters, using public exports, or managing SDK cache reset behavior. Use this before standard, PvP, SweetHouse, referral, NFT, or event parsing skills when the client setup is missing or questionable.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Set up the Sugar SDK
  tags:
    - sugar
    - sui
    - sdk
    - installation
---

# Sugar SDK installation

Use this skill for application code that imports `@sugarcasino/sdk`. If the task is about installing, configuring, operating, or troubleshooting `@sugarcasino/mcp`, its bundled MCP App, or its plugin bundle, use the `sugar-mcp` skill instead.

For `@sugarcasino/suifrens-display-system`, use [suifrens-display](../suifrens-display/SKILL.md) for rendering and [suifrens-animation](../suifrens-animation/SKILL.md) for playback or duels. Character rendering does not require registering `sugar()` on a Sui client.

Use the public Sugar SDK entrypoints. Check the installed package documentation or source before choosing an unfamiliar API; keep private exports and internal helpers out of app code.

## Default workflow

1. Confirm the app already uses the current Mysten Sui client APIs.
2. Install or verify `@sugarcasino/sdk`, `@mysten/sui`, and `@mysten/bcs`, matching the SDK package's Node.js and peer dependency requirements.
3. Extend the existing Sui client with `sugar()`.
4. Keep all Sugar transaction creation and serialization on that extended client instance.
5. Use `client.sugar.getConfig()` for supported coins, object ids, the NFT V1 package id, and price info. It returns an independent snapshot. Supply overrides through `sugar({ config })` when constructing the extension.
6. Route game transaction work to `create-standard-games` or `create-pvp-games` after setup. Route SweetHouse deposits, redeem requests, or delayed self-claims to [sweethouse](../sweethouse/SKILL.md), partner attribution or referral claims to [referrals](../referrals/SKILL.md), and NFT V1 catalog, ownership, or mint flows to [sugar-nft](../sugar-nft/SKILL.md).

## Public surface

Optional extension fields (`config`, `partner`, and `cacheTtl`) accept explicit `undefined`, including with `exactOptionalPropertyTypes`. This behaves like leaving the option out. Any values supplied in nested config overrides must still be valid.

The package exposes these public entrypoints:

- `@sugarcasino/sdk`
- `@sugarcasino/sdk/games`
- `@sugarcasino/sdk/utils`

Use these public imports:

```ts
import { sugar } from '@sugarcasino/sdk';
import type { SugarCoin, SugarNetwork } from '@sugarcasino/sdk';
import { GAMES, type PvPGame, type StandardGame } from '@sugarcasino/sdk/games';
import { parseCoinType, toBigInt, toU8, toU16, toU32 } from '@sugarcasino/sdk/utils';
```

The package root exposes `sugar`, `SugarClient`, `SUGAR_COINS`, `SUPPORTED_SUI_NETWORKS`, `SugarCoin`, and `SugarNetwork`. `SUGAR_COINS` is the readonly list of coin keys (`sui`, `usdc`); `SugarCoin` derives from it. Game ids and game-specific option types live in `@sugarcasino/sdk/games`, alongside `COIN_SIDES` (`heads`, `tails`) and `PVP_COINFLIP_ACTIONS` (`create`, `join`, `cancel`). Reuse these lists in selectors and validation. Parser and numeric helpers live in `@sugarcasino/sdk/utils`.

For a coin selector, read keys and metadata from `client.sugar.getConfig().coins`. The default `sui` entry resolves to TEST_SUI on testnet and native SUI on mainnet.

Use these game-specific public types when useful: `GAMES`, `Game`, `StandardGame`, `PvPGame`, `CoinSide`, `PvPCoinflipAction`, `CreateGameBetOptions`, `CoinflipTransactionOptions`, `KenoTransactionOptions`, `LimboTransactionOptions`, `PlinkoTransactionOptions`, `RangeTransactionOptions`, `SoccerTransactionOptions`, `WheelTransactionOptions`, `CreatePvPCoinflipTransactionOptions`, `JoinPvPCoinflipTransactionOptions`, and `CancelPvPCoinflipTransactionOptions`. These option types match exactly what `createGameBet` and the `pvpCoinflip` builders accept; the extension supplies the resolved config and partner itself.

Use these utilities instead of local replacements when relevant: `parseCoinType`, `toBigInt`, `toU32`, `toU16`, `toU8`, `DEFAULT_QUERY_LIMIT`, `DEFAULT_GAS_BUDGET_MIST`, `RANGE_POINT_LIMIT`, `DEFAULT_RANGE_SCALE`, and `DEFAULT_LIMBO_MULTIPLIER_SCALE`. For event helpers, Move float/i64 conversion, and raw generated numeric parsing, use [event-parsing](../event-parsing/SKILL.md).

Utility behavior:

- `toBigInt(value)` accepts `bigint`, finite numbers, strings parsed by native `BigInt()`, and booleans. Finite numbers truncate toward zero (`5.9` becomes `5n` and `-0.9` becomes `0n`). Strings can include base prefixes such as `0x`, and blank strings become `0n`. Invalid inputs throw `TypeError`. Negative converted values throw `RangeError`. Convert decimal currency inputs separately using the configured coin decimals.
- `toU8(value)`, `toU16(value)`, and `toU32(value)` return integers in `0..255`, `0..65535`, and `0..4294967295`, respectively. They use JavaScript `Number()` coercion, so `toU8('0x10')` returns `16`, `toU8('1e2')` returns `100`, and `toU8(2n)` returns `2`. Blank strings and non-finite results throw `TypeError`. Booleans, `null`, fractional results, and values outside the range throw `RangeError`.
- `DEFAULT_QUERY_LIMIT` is `50`. `getPvPCoinflipGames()` and `getPvPCoinflipGamesPage()` use it whenever `limit` is omitted, including when passing a cursor or signal.
- `parseCoinType(type)` extracts the normalized first generic coin type from a Move object type string.
- Event parsing, `parseGameDetails`, and raw Move float/i64 conversion belong in [event-parsing](../event-parsing/SKILL.md).

Transaction builders accept only a safe integer `number` or a `bigint` from `0` through `2^64 - 1` (the Move `u64` maximum) for base-unit amounts and bet counts. Other value types, including numeric strings, throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`. Convert decimal UI input to an exact base-unit `bigint` before building, for example `1_500_000_000n` for 1.5 SUI.

Do not import individual runtime game builders from `@sugarcasino/sdk`. Use the registered extension:

```ts
client.sugar.tx.createGameBet({ game, ...options });
client.sugar.tx.pvpCoinflip.createGame(options);
client.sugar.tx.pvpCoinflip.joinGame(options);
client.sugar.tx.pvpCoinflip.cancelGame(options);
client.sugar.tx.referral.claimCommission(options);
client.sugar.tx.referral.claimLevelUpUsdRewards(options);
client.sugar.tx.nftV1.mint(options);
client.sugar.tx.sweetHouse.deposit(options);
client.sugar.tx.sweetHouse.redeemRequest(options);
client.sugar.tx.sweetHouse.claimOwnRedeemRequestAfterDelay(options);
client.sugar.getPvPCoinflipGames(options); // Single-page array
client.sugar.getPvPCoinflipGamesPage(options); // { games, cursor, hasNextPage }
client.sugar.serializeTransactionToBase64({ transaction: tx });
```

## Runtime and installation

Use an ESM project (`"type": "module"`) with Node.js `^24.0.0 || ^26.0.0`. For a new integration, check the beta release’s peer dependencies before installing.

```bash
npm view @sugarcasino/sdk@beta version peerDependencies
npm install @sugarcasino/sdk@beta
```

The SDK targets `@mysten/sui@^3.0.1` and `@mysten/bcs@^2.1.4`. Use the same Sui SDK major across the app and its Mysten peers, including dApp Kit and Enoki when installed. See the [Sui 3.0 migration guide](https://sdk.mystenlabs.com/sui/migrations/sui-3.0).

To migrate an app from an older `@mysten/sui` major, run `npx @sugarcasino/codemod@beta --list` to see the available migrations, then preview one with `--dry --print` before applying it.

Keep the package version your application already requires. These instructions follow the npm packages in `SugarCasino/ts-sdks`. A skill version does not specify an SDK release.

## Client setup

Extend the Sui gRPC client:

```ts
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sugar } from '@sugarcasino/sdk';

const client = new SuiGrpcClient({
	baseUrl: 'https://fullnode.testnet.sui.io:443',
	network: 'testnet',
}).$extend(sugar());
```

For partner attribution, use the [referrals](../referrals/SKILL.md) skill.

If the app uses a custom extension name, preserve it consistently:

```ts
const client = new SuiGrpcClient({ baseUrl, network }).$extend(sugar({ name: 'sugarGames' }));

client.sugarGames;
```

If the published defaults lag a deployment, patch config through `sugar({ config })` instead of forking SDK internals:

```ts
const client = new SuiGrpcClient({ baseUrl, network }).$extend(
	sugar({
		config: {
			packageIds: {
				nftV1: '0x...',
				coinflip: '0x...', // Optional MVR-backed package override.
			},
			objectIds: { sweetHouse: '0x...' },
			coins: {
				sui: {
					priceInfoObjectId: '0x...',
				},
			},
		},
	}),
);
```

## Serialization

Serialize the transaction when the wallet, backend, or transport needs unsigned bytes:

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'coinflip',
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	stake: 1_000_000_000n,
	side: 'heads',
});

const base64 = await client.sugar.serializeTransactionToBase64({
	transaction: tx,
});
```

## Parameters and events

Use `client.sugar.getGameParameters({ game, coinType, ...options })` when an app needs live on-chain game bounds or RTP parameters. `coinType` is required because parameters are stored per game and coin type. The SDK already converts generated Move float fields to JavaScript numbers.

The SDK caches parsed parameters for `cacheTtl`, which defaults to 30 minutes. Concurrent reads share a pending load until it settles. On a cached read, aborting a caller’s signal cancels that caller’s wait. Other callers can still receive the result. Pass `ignoreCache: true` to force an on-chain refresh when stale parameters would be risky. Pass a non-positive `cacheTtl` to `sugar({ cacheTtl })` to disable SDK-managed game parameter caching, or call `client.sugar.reset()` to clear cached reads for that extension instance. Subsequent PvP Coinflip lobby reads fetch a fresh registry ID even when a lookup started before the reset is still pending.

For event parsing, raw generated BCS numeric conversion, and direct BCS event helpers, use [event-parsing](../event-parsing/SKILL.md).

## Gotchas

- Set custom coin `decimals` to an integer from 0 through 255, the range of Sui’s on-chain coin metadata. When two keys identify the same coin type, configure identical decimals and price-info object IDs.
- Invalid package/object ids, coin metadata (`coinType`, `decimals`, or `priceInfoObjectId`), or missing price-info object ids throw `TypeError`. Unsupported networks and coin types throw `RangeError`.
- Keep frontends and backends on the same `owner` wallet address used to build transactions.
- Keep amounts as `bigint` once they leave the UI layer.
- Use `client.sugar.getConfig().coins` for supported `coinType` and `decimals`; do not duplicate decimal constants in app code unless runtime config requires it.
- Each `client.sugar.getConfig()` call returns an independent snapshot. Changes to its nested fields are local to that snapshot. Configure overrides through `sugar({ config })` when creating the extension.
- The resolved `coins` dictionary has a null prototype. Use `Object.hasOwn(coins, key)` for key checks; `Object.keys()`, `Object.values()` and JSON serialization work as usual.
- Prefer SDK-resolved supported coin metadata from `client.sugar.getConfig()` for debugging, inspection, or UI coin selectors; simple examples can pass the expected coin type directly.
- Standard games resolve the price-info object id from the selected coin's `priceInfoObjectId` metadata.
- `packageIds.nftV1` is configured by network because it is not resolved from MVR. Generated game, referral, and core bindings currently use `@suigar/*` MVR names by default, with optional `packageIds` entries for explicit package overrides. These on-chain names are independent of the npm `@sugarcasino/*` scope; verify installed bindings before overriding them. Use `objectIds` for singleton objects such as `sweetHouse` and `nftV1Factory`.
- Use `client.sugar.getConfig().packageIds.nftV1` and `objectIds.nftV1Factory` for NFT V1 catalog, ownership, and mint flows; use [sugar-nft](../sugar-nft/SKILL.md) for that flow.
- Use [sweethouse](../sweethouse/SKILL.md) for public pool deposits, redeem requests, and delayed redeem-request claims. Those builders live under `client.sugar.tx.sweetHouse` and are not standard game bets.
- Use `SugarCoin` and `SugarNetwork` when app code needs supported coin or network types.
- For object reads, parse object `content`, not `objectBcs`.
- Do not hand-decode `BetResultEvent.game_details`; use [event-parsing](../event-parsing/SKILL.md).
- Do not move SDK runtime builders out of `client.sugar.tx` or rely on private package paths.

## Implementation checklist

1. Install and import `@sugarcasino/sdk`, `@mysten/sui`, and `@mysten/bcs`.
2. Extend the current Sui client with `sugar()`.
3. Confirm the client uses the intended supported network.
4. Keep transaction creation and serialization on the same extended client instance.
5. Keep the consuming app on ESM and pass the explicit `network` required by current client constructors.
6. Route game-specific work to the standard or PvP skill after base setup; use [sweethouse](../sweethouse/SKILL.md) for SweetHouse public pool flows, [sugar-nft](../sugar-nft/SKILL.md) for NFT V1 catalog/ownership/mint flows, [event-parsing](../event-parsing/SKILL.md) for event or raw numeric parsing, and [referrals](../referrals/SKILL.md) for attribution or reward claims.
