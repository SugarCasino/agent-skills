# Range

The player chooses an interval and bets that the roll lands inside it, or outside it with `outOfRange: true`.

## Inputs

- `leftPoint: number`
- `rightPoint: number`
- `outOfRange?: boolean`
- `scale?: number`

Do not pre-scale range points in app code. The SDK sends `Math.round(point * scale)` for each point. `scale` defaults to `DEFAULT_RANGE_SCALE` (`1_000_000`), and scaled points are bounded by `RANGE_POINT_LIMIT` (`100_000_000`), both from `@sugarcasino/sdk/utils`. With the default scale, valid UI values are `0` to `100`; pass those human values to the SDK. A larger `scale` shrinks the valid UI range, for example `0` to `10` with `10_000_000`.

Before building, the SDK throws `RangeError` unless the scaled points are safe integers with `0 <= leftPoint < rightPoint <= RANGE_POINT_LIMIT`, the bounds the contract enforces. It does not check the live `min_zone_size` and `max_zone_size` parameters.

## Parameters

- `min_zone_size`
- `max_zone_size`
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
