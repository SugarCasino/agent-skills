# Keno

The player chooses board positions for a selected Keno configuration.

## Inputs

Required:

- `configId: number`
- `picks: number[]`: the player-selected board positions.

Optional:

- None.

Rules:

- Pass `picks` as plain numbers. The SDK validates each value as a u8-compatible integer; do not pre-encode them.

## Parameters

- `configs.contents`, each with its own `draw_count`, `paytable`, `min_rtp` and `max_rtp`
- `max_number_of_games` of the selected config: maximum `betCount`
- `board_size`, `min_picks` and `max_picks` of the selected config: bounds for `picks`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'keno',
	owner,
	coinType,
	stake: 1_000_000_000n,
	configId,
	picks,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `keno_config`
- `board_size`
- `draw_count`
- `picks`
- `drawn_numbers`
- `hit_count`
- `multiplier`
- `payout_amount`
- `actual_rtp`
