# Coinflip

The player chooses a coin side.

## Inputs

- `side: 'heads' | 'tails'`

Preserve the UI-selected side exactly. Do not substitute local random coin-flip logic before building the transaction.

## Parameters

Coinflip publishes only `min_stake` and `max_stake`, with no maximum `betCount`.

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
