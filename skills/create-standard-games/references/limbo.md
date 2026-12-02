# Limbo

The player bets against a target multiplier.

## Inputs

- `targetMultiplier: number`
- `scale?: number`, for advanced integrations only

Keep the UI multiplier as a decimal number until it reaches the SDK. The SDK sends `Math.round(targetMultiplier * scale)` and `scale` to the contract. `scale` defaults to `DEFAULT_LIMBO_MULTIPLIER_SCALE` (`100`) from `@sugarcasino/sdk/utils`, so `2.5` becomes `250` and precision beyond two decimals is rounded away.

Before building, the SDK throws `RangeError` unless `scale` is a positive safe integer and the rounded multiplier is a safe integer above `0`. It does not check `min_target_multiplier` or `max_target_multiplier`; validate those in the UI.

## Parameters

- `min_target_multiplier`
- `max_target_multiplier`
- `max_number_of_games`: maximum `betCount`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'limbo',
	owner,
	coinType,
	stake: 1_000_000_000n,
	targetMultiplier,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `payout_amount`
- `win`
- `roll_multiplier`
- `payout_multiplier`
- `target_multiplier`
- `actual_rtp`
