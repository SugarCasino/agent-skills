# PvP Coinflip specification

Use this specification for application code that imports `@sugarcasino/sdk` and builds PvP Coinflip. If the user is using MCP tools instead of SDK code, use `sugar-mcp`; the MCP create input is `creatorSide`, which maps to SDK `side`.

Use the SDK PvP Coinflip builders, BCS helpers, and registry lookup behavior. Do not adapt standard bet builders for PvP.

## Default workflow

1. Identify the PvP action: `create`, `join`, or `cancel`.
2. Use the action-specific `client.sugar.tx.pvpCoinflip` builder.
3. Pass `gameId` to `joinGame` and `cancelGame`.
4. Use `client.sugar.getPvPCoinflipGamesPage(options?)` for a paginated lobby or `getPvPCoinflipGames(options?)` for a single-page array.
5. Use `client.sugar.bcs.PvPCoinflipGame.get({ client, objectId })` when one live pending game object is needed.
6. Decode PvP events with generated BCS helpers.
7. Decode any accompanying standard `BetResultEvent.game_details` with [event parsing](../../event-parsing/references/events.md).

## Live parameters

Read `client.sugar.getGameParameters({ game: 'pvp-coinflip', coinType })` before presenting or validating current PvP stake limits or game settings. Results are cached for 30 minutes by default; use `ignoreCache: true` when the lobby requires a fresh on-chain read.

Use `PvPCoinflipAction` and `PvPGame` from `@sugarcasino/sdk/games` when app code needs typed action or game values.

## Actions

### Create

Use `create` when the first player opens a PvP Coinflip match.

Required: `owner`, `coinType`, `stake`, `side`.

Optional: `isPrivate`, `metadata`, `gasBudget`, `useGasCoin`.

```ts
const tx = client.sugar.tx.pvpCoinflip.createGame({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	stake: 1_000_000_000n,
	side: 'tails',
	isPrivate: true,
});
```

Preserve the creator-selected side and privacy flag exactly. Pass the base-unit `stake` as a safe integer `number` or a `bigint` from `0` through `2^64 - 1`. Other types throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`.

### Join

Use `join` when a second player accepts an unresolved match.

Required: `owner`, `coinType`, `gameId`.

Optional: `maxStake`, `metadata`, `gasBudget`, `useGasCoin`.

```ts
const tx = client.sugar.tx.pvpCoinflip.joinGame({
	owner,
	coinType: game.coin_type,
	gameId: game.id,
	maxStake: maxAcceptedStake,
});
```

Join derives the stake from `gameId` and resolves the selected coin's `priceInfoObjectId` from SDK coin metadata. Do not pass stake, side, or custom coin callbacks for join.

Set `maxStake` to the maximum stake the user accepted, using a non-negative `bigint` in the lobby currency’s base units. For a six-decimal USDC lobby, `1_500_000n` authorizes 1.5 USDC. The cap excludes gas. When the transaction builds, the SDK reads the live game object and rejects with `RangeError` if its `stake_per_player` exceeds the cap, if `maxStake` is not a non-negative `bigint`, or if the normalized `coinType` differs from the game's coin type. Pass the lobby entry's `coin_type` as `coinType`. Without `maxStake`, join accepts whatever stake the game holds at build time.

### Cancel

Use `cancel` when the creator cancels an unresolved match.

Required: `owner`, `coinType`, `gameId`.

Optional: `gasBudget`. Cancel does not build a bet coin or write metadata, so do not pass `metadata` or `useGasCoin`.

```ts
const tx = client.sugar.tx.pvpCoinflip.cancelGame({
	owner,
	coinType: game.coin_type,
	gameId: game.id,
});
```

Keep cancellation tied to the on-chain `gameId`; do not reuse create or join payload shapes.

## Lobby and object reads

`getPvPCoinflipGames()` lists unresolved matches from the PvP registry on the active network.

- Registry membership is the live pending-state signal. The SDK requests game values inline with the dynamic-field page. If that request fails, it retries the page without values and fetches the referenced games in bulk. An aborted signal stops the fallback. Concurrent callers share the registry ID lookup. A signal cancels that caller’s wait and follows its page and object requests.
- Joined and resolved games are removed from the registry and their live `Game` objects are deleted.
- Per-object fetch or parse failures are skipped by default so a stale registry entry does not reject the whole lookup.
- Pass `throwOnError: true` when the caller wants strict rejection.
- Forward supported dynamic-field options such as `limit`, `cursor`, or `signal`.
- Both methods use `DEFAULT_QUERY_LIMIT` (`50`) whenever `limit` is omitted, including cursor-only and signal-only calls.
- Each entry includes `coin_type`, derived from the Move object type. Use that coin type when joining or canceling the selected match.
- Use `getPvPCoinflipGames()` for an array from a single page. For continuation, `getPvPCoinflipGamesPage()` returns `{ games, cursor, hasNextPage }` with the provider's metadata on both read paths. A page can have a continuation even when every game was skipped.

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

If `hasNextPage` is true, require a nonempty cursor that has not already been consumed before fetching the next page.

```ts
const gameObject = await client.sugar.bcs.PvPCoinflipGame.get({ client, objectId: gameId });
const stake = BigInt(gameObject.json.stake_per_player);
```

## Event decoding

Use:

- `client.sugar.bcs.PvPCoinflipGameCreatedEvent`
- `client.sugar.bcs.PvPCoinflipGameResolvedEvent`
- `client.sugar.bcs.PvPCoinflipGameCancelledEvent`

When a flow also decodes `BetResultEvent`, use [event parsing](../../event-parsing/references/events.md) for the `parseSugarEvent`, `parseGameEvent`, and `parseGameDetails` pattern.

## Gotchas

- Do not model PvP Coinflip with `createGameBet`.
- Do not pass explicit coin object ids; let the SDK build the coin input from balance.
- For partner attribution, follow [referrals](../../referrals/SKILL.md); do not set `metadata.partner` or `metadata.referrer`.
- Treat lobby ids, game ids, and privacy flags as explicit product state.
- After join and resolution, inspect emitted events instead of expecting the `Game` object to remain on-chain.
- Use `client.sugar.getConfig().coins` when the UI needs supported coin metadata.
- Use the root-exported `SugarCoin` type when app code needs typed supported coin keys.

## Implementation checklist

1. Confirm whether the feature is create, join, or cancel.
2. Wire the flow to the matching `pvpCoinflip.createGame`, `joinGame`, or `cancelGame` builder.
3. For join or cancel, pass `gameId` and `coinType`.
4. Read unresolved lobby state with the page helper when the UI exposes continuation.
5. Fetch a specific live match with `client.sugar.bcs.PvPCoinflipGame.get({ client, objectId: gameId })` when needed.
6. Parse emitted PvP events with generated BCS helpers.
7. Parse `BetResultEvent.game_details` with [event parsing](../../event-parsing/references/events.md) when displaying bet result details.
