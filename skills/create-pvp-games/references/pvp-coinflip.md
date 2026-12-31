# PvP Coinflip

Build PvP Coinflip with the `client.sugar.tx.pvpCoinflip` builders, BCS helpers, and registry lookups below.

## Types and naming

- Use `PvPCoinflipAction` and `PvPGame` from `@sugarcasino/sdk/games` for typed action or game values.
- Use the root-exported `SugarCoin` type for typed supported coin keys.
- The MCP create input `creatorSide` maps to SDK `side`.

## Live parameters

Read parameters before presenting or validating current PvP stake limits or game settings:

```ts
const parameters = await client.sugar.getGameParameters({ game: 'pvp-coinflip', coinType });
```

- Returns `min_stake` and `house_edge_bps`. PvP Coinflip publishes no maximum stake.
- Pass `ignoreCache: true` when the lobby needs a fresh on-chain read.

## Actions

Rules for every action:

- Use the builder and input shape of the action; each action has its own.
- Do not pass explicit coin object ids. The SDK builds the coin input from balance.
- Do not set `metadata.partner` or `metadata.referrer`. For partner attribution, follow [referrals](../../referrals/SKILL.md).
- Treat lobby ids, game ids, and privacy flags as explicit product state.

### Create

The first player opens a match.

Required:

- `owner`
- `coinType`
- `stake`
- `side`

Optional:

- `isPrivate`
- `metadata`
- `gasBudget`
- `useGasCoin`

```ts
const tx = client.sugar.tx.pvpCoinflip.createGame({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	stake: 1_000_000_000n,
	side: 'tails',
	isPrivate: true,
});
```

- Set `useGasCoin: false` when a sponsor pays the gas and the transaction spends native SUI: the gas coin belongs to the sponsor. The same applies to join.
- Pass the creator's `side` and `isPrivate` unchanged.
- A `side` other than `'heads'` or `'tails'` throws `RangeError`.
- Pass the base-unit `stake` as a safe integer `number` or a `bigint` from `0` through `2^64 - 1`.
- A `stake` of another type throws `TypeError`. A fractional, unsafe, negative, or larger `stake` throws `RangeError`.

### Join

A second player accepts an unresolved match.

Required:

- `owner`
- `coinType`
- `gameId`

Optional:

- `maxStake`
- `metadata`
- `gasBudget`
- `useGasCoin`

```ts
const tx = client.sugar.tx.pvpCoinflip.joinGame({
	owner,
	coinType: game.coin_type,
	gameId: game.id,
	maxStake: maxAcceptedStake,
});
```

- Do not pass stake, side, or custom coin callbacks. Join derives the stake from `gameId` and resolves the coin's `priceInfoObjectId` from SDK coin metadata.
- Set `maxStake` to the most the user accepted, as a non-negative `bigint` in the lobby coin's base units. For a six-decimal USDC lobby, `1_500_000n` authorizes 1.5 USDC. The cap excludes gas.
- Without `maxStake`, join accepts whatever stake the game holds at build time.

At build time the SDK reads the live game object and throws `RangeError` when:

- the game's `stake_per_player` exceeds `maxStake`.
- `maxStake` is not a non-negative `bigint`.
- the normalized `coinType` differs from the game's coin type.

### Cancel

The creator cancels an unresolved match.

Required:

- `owner`
- `coinType`
- `gameId`

Optional:

- `gasBudget`

```ts
const tx = client.sugar.tx.pvpCoinflip.cancelGame({
	owner,
	coinType: game.coin_type,
	gameId: game.id,
});
```

- Do not pass `metadata` or `useGasCoin`. Cancel builds no bet coin and writes no metadata.

## Lobby and object reads

- `client.sugar.getPvPCoinflipGames(options?)`: a single-page array of unresolved matches from the PvP registry on the active network.
- `client.sugar.getPvPCoinflipGamesPage(options?)`: `{ games, cursor, hasNextPage }`, for continuation.

- Treat registry membership as the live pending-state signal. Joined and resolved games are removed from the registry and their `Game` objects are deleted; read the outcome from emitted events.
- Pass each entry's `coin_type`, derived from the Move object type, as `coinType` when joining or canceling that match.
- The SDK requests game values inline with the dynamic-field page. If that request fails, it retries the page without values and fetches the referenced games in bulk. An aborted signal stops the fallback.
- Concurrent callers share the registry ID lookup. A signal cancels that caller's wait and follows its page and object requests.
- Per-object fetch or parse failures are skipped by default so a stale registry entry does not reject the whole lookup. Skipped entries shorten the page, and a page can have a continuation even when every game was skipped. Pass `throwOnError: true` for strict rejection.
- Forward supported dynamic-field options such as `limit`, `cursor`, or `signal`. When `limit` is omitted, both methods use `DEFAULT_QUERY_LIMIT` (`50`), including cursor-only and signal-only calls.
- If `hasNextPage` is true, require a nonempty cursor that has not already been consumed before fetching the next page:

```ts
const page = await client.sugar.getPvPCoinflipGamesPage({ signal });
if (page.hasNextPage && page.cursor) {
	const nextPage = await client.sugar.getPvPCoinflipGamesPage({
		cursor: page.cursor,
		signal,
	});
	// Append nextPage.games to the lobbies already displayed.
}
```

Read one live pending game object:

```ts
const gameObject = await client.sugar.bcs.PvPCoinflipGame.get({ client, objectId: gameId });
const stake = BigInt(gameObject.json.stake_per_player);
```

## Event decoding

Decode PvP events with:

- `client.sugar.bcs.PvPCoinflipGameCreatedEvent`
- `client.sugar.bcs.PvPCoinflipGameResolvedEvent`
- `client.sugar.bcs.PvPCoinflipGameCancelledEvent`

When a flow also decodes `BetResultEvent`, use [event parsing](../../event-parsing/references/events.md) for the `parseSugarEvent`, `parseGameEvent`, and `parseGameDetails` pattern.
