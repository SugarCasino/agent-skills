# Wheel

The player spins a selected Wheel configuration.

## Inputs

Required:

- `configId: number`

Optional:

- None.

## Parameters

- `configs.contents`, each with its own `num_cases` and `multipliers`
- `max_number_of_spins`: maximum `betCount`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'wheel',
	owner,
	coinType,
	stake: 1_000_000_000n,
	configId,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `case_index`
- `multiplier`
- `payout_amount`
- `wheel_config`
- `spin_value`
