# Range specification

Use this specification for `client.sugar.tx.createGameBet({ game: 'range', ... })` when the player chooses a bounded interval and optionally targets the outside of that interval.

## Inputs

Required:

- `owner`
- `coinType`
- `stake`
- `leftPoint: number`
- `rightPoint: number`

Optional range-specific fields:

- `outOfRange?: boolean`
- `scale?: number`

Shared optional fields are `cashStake`, `betCount`, `metadata`, `gasBudget`, and `useGasCoin`.

## Parameters

Read current bounds with:

```ts
const parameters = await client.sugar.getGameParameters({
	game: 'range',
	coinType,
});
```

Useful on-chain fields:

- `min_stake`
- `max_stake`
- `min_zone_size`
- `max_zone_size`
- `max_number_of_games`

Validate non-default `betCount` against `max_number_of_games`.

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

Do not pre-scale range points in app code. The SDK sends `Math.round(point * scale)` for each point. `scale` defaults to `DEFAULT_RANGE_SCALE` (`1_000_000`), and scaled points are bounded by `RANGE_POINT_LIMIT` (`100_000_000`), both from `@sugarcasino/sdk/utils`. With the default scale, valid UI values are `0` to `100`; pass those human values to the SDK. A larger `scale` shrinks the valid UI range, for example `0` to `10` with `10_000_000`.

Before building, the SDK throws `RangeError` unless the scaled points are safe integers with `0 <= leftPoint < rightPoint <= RANGE_POINT_LIMIT`, the bounds the contract enforces. The SDK does not check the live `min_zone_size` and `max_zone_size` parameters.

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
