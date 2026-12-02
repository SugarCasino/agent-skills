---
name: installation
description: Use when installing, scaffolding, or fixing the base @sugarcasino/sdk integration with the current Mysten Sui TypeScript SDK (the sugar() client extension, networks, NFT V1 package id, object ids, coin metadata, serialization, SDK config, live game parameters, cache reset, or public exports), including before any game, SweetHouse, referral, NFT, or event parsing skill when client setup is missing or questionable.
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

This skill covers application code that imports `@sugarcasino/sdk`. For `@sugarcasino/mcp`, its bundled MCP App, or its plugin bundle, use `sugar-mcp`. For `@sugarcasino/suifrens-display-system`, use [suifrens-display](../suifrens-display/SKILL.md) for rendering and [suifrens-animation](../suifrens-animation/SKILL.md) for playback or duels; character rendering does not need `sugar()` on a Sui client.

Use only the public SDK entrypoints. Check the installed package documentation or source before choosing an unfamiliar API, and keep private exports and internal helpers out of app code.

## Default workflow

1. Confirm the app is an ESM project already on the current Mysten Sui client APIs.
2. Install or verify `@sugarcasino/sdk`, `@mysten/sui`, and `@mysten/bcs`, matching the SDK's Node.js and peer dependency requirements.
3. Extend the existing Sui client with `sugar()`, passing the explicit `network` the client constructor requires, and confirm it is a supported network.
4. Build and serialize every Sugar transaction on that extended client instance.
5. Read supported coins, object ids, the NFT V1 package id, and price info from `client.sugar.getConfig()`.
6. Hand off the next task: standard games to `create-standard-games`, PvP to `create-pvp-games`, SweetHouse deposits, redeem requests, and delayed self-claims to [sweethouse](../sweethouse/SKILL.md), partner attribution and referral claims to [referrals](../referrals/SKILL.md), NFT V1 catalog, ownership, and mint flows to [sugar-nft](../sugar-nft/SKILL.md), and events, `BetResultEvent.game_details`, or raw Move float/i64 conversion to [event-parsing](../event-parsing/SKILL.md).

## Runtime and installation

Use an ESM project (`"type": "module"`) with Node.js `^24.0.0 || ^26.0.0`. For a new integration, check the beta release's peer dependencies before installing.

```bash
npm view @sugarcasino/sdk@beta version peerDependencies
npm install @sugarcasino/sdk@beta
```

The SDK targets `@mysten/sui@^3.0.1` and `@mysten/bcs@^2.1.4`. Use the same Sui SDK major across the app and its Mysten peers, including dApp Kit and Enoki when installed. See the [Sui 3.0 migration guide](https://sdk.mystenlabs.com/sui/migrations/sui-3.0).

To migrate an app from an older `@mysten/sui` major, run `npx @sugarcasino/codemod@beta --list` to see the available migrations, then preview one with `--dry --print` before applying it.

Keep the package version the application already requires. These instructions follow the npm packages in `SugarCasino/ts-sdks`; a skill version does not specify an SDK release.

## Client setup

```ts
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sugar } from '@sugarcasino/sdk';

const client = new SuiGrpcClient({
	baseUrl: 'https://fullnode.testnet.sui.io:443',
	network: 'testnet',
}).$extend(sugar());
```

If the app uses a custom extension name, keep it consistent:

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

The optional extension fields `config`, `partner`, and `cacheTtl`, and optional transaction fields such as `betCount`, accept explicit `undefined`, including under `exactOptionalPropertyTypes`, and behave as if left out. Values supplied in nested config overrides must still be valid.

`packageIds.nftV1` is configured per network because it is not resolved from MVR. Generated game, referral, and core bindings use `@suigar/*` MVR names by default, and optional `packageIds` entries override them. These on-chain names are independent of the npm `@sugarcasino/*` scope, so verify the installed bindings before overriding them. Use `objectIds` for singleton objects such as `sweetHouse` and `nftV1Factory`.

## Config and coins

For coin selectors, debugging, and inspection, read `coinType` and `decimals` from `client.sugar.getConfig().coins` instead of duplicating decimal constants in app code, unless runtime config requires it. Simple examples can pass the expected coin type directly. The default `sui` entry resolves to TEST_SUI on testnet and native SUI on mainnet.

Standard games resolve the price-info object id from the selected coin's `priceInfoObjectId`. Custom coin `decimals` must be an integer from 0 through 255, the range of Sui's on-chain coin metadata. When two keys identify the same coin type, give them identical decimals and price-info object ids.

Invalid package or object ids, invalid coin metadata (`coinType`, `decimals`, or `priceInfoObjectId`), and missing price-info object ids throw `TypeError`. Unsupported networks and coin types throw `RangeError`.

## Public surface

The package has three entrypoints: `@sugarcasino/sdk`, `@sugarcasino/sdk/games`, and `@sugarcasino/sdk/utils`.

```ts
import { sugar } from '@sugarcasino/sdk';
import type { SugarCoin, SugarNetwork } from '@sugarcasino/sdk';
import { GAMES, type PvPGame, type StandardGame } from '@sugarcasino/sdk/games';
import { parseCoinType, toBigInt, toU8, toU16, toU32 } from '@sugarcasino/sdk/utils';
```

The root exposes `sugar`, `SugarClient`, `SUGAR_COINS`, `SUPPORTED_SUI_NETWORKS`, `SugarCoin`, and `SugarNetwork`. `SUGAR_COINS` is the readonly list of coin keys (`sui`, `usdc`) that `SugarCoin` derives from; use `SugarCoin` and `SugarNetwork` when app code needs supported coin or network types.

`@sugarcasino/sdk/games` holds game ids and game-specific option types, along with `COIN_SIDES` (`heads`, `tails`) and `PVP_COINFLIP_ACTIONS` (`create`, `join`, `cancel`); reuse these lists in selectors and validation. Its public types are `GAMES`, `Game`, `StandardGame`, `PvPGame`, `CoinSide`, `PvPCoinflipAction`, `CreateGameBetOptions`, `CoinflipTransactionOptions`, `KenoTransactionOptions`, `LimboTransactionOptions`, `PlinkoTransactionOptions`, `RangeTransactionOptions`, `SoccerTransactionOptions`, `WheelTransactionOptions`, `CreatePvPCoinflipTransactionOptions`, `JoinPvPCoinflipTransactionOptions`, and `CancelPvPCoinflipTransactionOptions`. The option types match exactly what `createGameBet` and the `pvpCoinflip` builders accept; the extension supplies the resolved config and partner.

`@sugarcasino/sdk/utils` holds parser and numeric helpers. Use these instead of local replacements: `parseCoinType`, `toBigInt`, `toU32`, `toU16`, `toU8`, `DEFAULT_QUERY_LIMIT`, `DEFAULT_GAS_BUDGET_MIST`, `RANGE_POINT_LIMIT`, `DEFAULT_RANGE_SCALE`, and `DEFAULT_LIMBO_MULTIPLIER_SCALE`.

- `toBigInt(value)` accepts `bigint`, finite numbers, strings parsed by native `BigInt()`, and booleans. Finite numbers truncate toward zero (`5.9` becomes `5n` and `-0.9` becomes `0n`). Strings can include base prefixes such as `0x`, and blank strings become `0n`. Invalid inputs throw `TypeError`. Negative converted values throw `RangeError`. Convert decimal currency input separately using the configured coin decimals.
- `toU8(value)`, `toU16(value)`, and `toU32(value)` return integers in `0..255`, `0..65535`, and `0..4294967295`. They use JavaScript `Number()` coercion, so `toU8('0x10')` returns `16`, `toU8('1e2')` returns `100`, and `toU8(2n)` returns `2`. Blank strings and non-finite results throw `TypeError`. Booleans, `null`, fractional results, and values outside the range throw `RangeError`.
- `DEFAULT_QUERY_LIMIT` is `50`. `getPvPCoinflipGames()` and `getPvPCoinflipGamesPage()` use it whenever `limit` is omitted, including when passing a cursor or signal.
- `parseCoinType(type)` extracts the normalized first generic coin type from a Move object type string.

## Transactions

Runtime builders live only on the registered extension.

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

Builders accept only a safe integer `number` or a `bigint` from `0` through `2^64 - 1` (the Move `u64` maximum) for base-unit amounts and bet counts. Other value types, including numeric strings, throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`. Convert decimal UI input to an exact base-unit `bigint` before building, for example `1_500_000_000n` for 1.5 SUI, and keep amounts as `bigint` once they leave the UI layer.

Serialize when the wallet, backend, or transport needs unsigned bytes:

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

## Game parameters and cache

`client.sugar.getGameParameters({ game, coinType, ...options })` returns live on-chain game bounds and RTP parameters. `coinType` is required because parameters are stored per game and coin type. The SDK already converts generated Move float fields to JavaScript numbers.

Parsed parameters are cached for `cacheTtl`, which defaults to 30 minutes. Concurrent reads share a pending load until it settles. On a cached read, aborting one caller's signal cancels that caller's wait, and other callers can still receive the result. Pass `ignoreCache: true` to force an on-chain refresh when stale parameters would be risky. Pass a non-positive `cacheTtl` to `sugar({ cacheTtl })` to disable SDK-managed parameter caching, or call `client.sugar.reset()` to clear cached reads for that extension instance. After a reset, PvP Coinflip lobby reads fetch a fresh registry ID even if a lookup started before the reset is still pending.

## Gotchas

- Each `client.sugar.getConfig()` call returns an independent snapshot, so changing its nested fields affects only that snapshot. Configure overrides through `sugar({ config })` when creating the extension.
- The resolved `coins` dictionary has a null prototype: check keys with `Object.hasOwn(coins, key)`; `Object.keys()`, `Object.values()`, and JSON serialization work as usual.
- Do not import individual game builders from `@sugarcasino/sdk`, move builders out of `client.sugar.tx`, or rely on private package paths.
- The SweetHouse builders are pool operations, not standard game bets.
- Frontends and backends must use the same `owner` wallet address that built the transaction.
- For object reads, parse object `content`, not `objectBcs`.

## Implementation checklist

- The app is ESM on a supported Node.js version.
- The app and its Mysten peers share one Sui SDK major.
- The client passes an explicit, supported `network`.
- Every Sugar transaction is built and serialized on the same extended client.
- Amounts are base-unit `bigint` values once they leave the UI layer.
- Coin types and decimals come from `client.sugar.getConfig().coins`.
