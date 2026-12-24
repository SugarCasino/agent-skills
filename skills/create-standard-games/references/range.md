# Range

The player chooses an interval and bets that the roll lands inside it, or outside it with `outOfRange: true`.

## Inputs

Required:

- `leftPoint: number`
- `rightPoint: number`

Optional:

- `outOfRange?: boolean`
- `scale?: number`: defaults to `DEFAULT_RANGE_SCALE` (`1_000_000`) from `@sugarcasino/sdk/utils`.

Rules:

- Pass human UI values; do not pre-scale range points in app code. The SDK sends `Math.round(point * scale)` for each point.
- Scaled points are bounded by `RANGE_POINT_LIMIT` (`100_000_000`) from `@sugarcasino/sdk/utils`. With the default `scale`, valid UI values are `0` to `100`.
- A larger `scale` shrinks the valid UI range, for example `0` to `10` with `10_000_000`.
- The SDK throws `RangeError` before building unless the scaled points are safe integers with `0 <= leftPoint < rightPoint <= RANGE_POINT_LIMIT`, the bounds the contract enforces.
- Validate `min_zone_size` and `max_zone_size` from live parameters in the UI. The SDK does not check them.

## Parameters

- `min_zone_size`
- `max_zone_size`
- `min_rtp` and `max_rtp`
- `max_number_of_games`: maximum `betCount`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'range',
	owner,
	coinType,
	stake: 1_000_000_000n,
	leftPoint,
	rightPoint,
	outOfRange,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `roll_value`
- `win`
- `payout_amount`
- `payout_multiplier`
- `left_point`
- `right_point`
- `zone_size`
- `winning_zone_size`
- `is_out_range`
- `bet_threshold`
- `roll_under`
- `range_mode`
- `win_probability`
- `win_multiplier`
- `actual_rtp`
