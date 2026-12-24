# Limbo

The player bets against a target multiplier.

## Inputs

Required:

- `targetMultiplier: number`

Optional:

- `scale?: number`: for advanced integrations only. Defaults to `DEFAULT_LIMBO_MULTIPLIER_SCALE` (`100`) from `@sugarcasino/sdk/utils`.

Rules:

- Keep the UI multiplier as a decimal number until it reaches the SDK. The SDK sends `Math.round(targetMultiplier * scale)` and `scale` to the contract.
- With the default `scale`, `2.5` becomes `250` and precision beyond two decimals is rounded away.
- The SDK throws `RangeError` before building unless `scale` is a positive safe integer and the rounded multiplier is a safe integer above `0`.
- Validate `min_target_multiplier` and `max_target_multiplier` in the UI. The SDK does not check them.

## Parameters

- `min_target_multiplier`
- `max_target_multiplier`
- `min_rtp` and `max_rtp`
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
