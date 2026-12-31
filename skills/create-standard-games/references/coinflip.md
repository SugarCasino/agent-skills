# Coinflip

The player chooses a coin side.

## Inputs

Required:

- `side: 'heads' | 'tails'`

Optional:

- None.

Rules:

- Pass the UI-selected `side` unchanged. Do not substitute local random coin-flip logic before building the transaction.
- Any other `side`, such as `'Tails'` or `undefined`, throws `RangeError`.

## Parameters

- `house_edge`, `min_stake` and `max_stake`. Coinflip publishes no maximum `betCount`.

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'coinflip',
	owner,
	coinType,
	stake: 1_000_000_000n,
	side: 'heads',
});
```

## Result details

`BetResultEvent.game_details` includes:

- `player_bet`
- `coin_outcome`
