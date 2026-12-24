# Plinko

The player drops balls on a selected Plinko board configuration.

## Inputs

Required:

- `configId: number`

Optional:

- None.

## Parameters

- `configs.contents`, each with its own `num_rows` and `multipliers`
- `max_number_of_balls`: maximum `betCount`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'plinko',
	owner,
	coinType,
	stake: 1_000_000_000n,
	configId,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `slot_index`
- `multiplier`
- `payout_amount`
- `plinko_config`
