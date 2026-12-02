# Limbo specification

Use this specification for `client.sugar.tx.createGameBet({ game: 'limbo', ... })` when the player bets against a target multiplier.

## Inputs

Required:

- `owner`
- `coinType`
- `stake`
- `targetMultiplier: number`

Shared optional fields are `cashStake`, `betCount`, `metadata`, `gasBudget`, and `useGasCoin`. `scale` is available for advanced integrations; ordinary UI code should pass human decimal multipliers and let the SDK apply the default scale.

## Parameters

Read current bounds with:

```ts
const parameters = await client.sugar.getGameParameters({
	game: 'limbo',
	coinType,
});
```

Useful on-chain fields:

- `min_stake`
- `max_stake`
- `min_target_multiplier`
- `max_target_multiplier`
- `max_number_of_games`

Validate non-default `betCount` against `max_number_of_games`.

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

Keep UI multiplier input as a decimal number until it reaches the SDK. The SDK sends `Math.round(targetMultiplier * scale)` and `scale` to the contract. `scale` defaults to `DEFAULT_LIMBO_MULTIPLIER_SCALE` (`100`) from `@sugarcasino/sdk/utils`, so `2.5` becomes `250`, and precision beyond two decimals is rounded away. Before building, the SDK throws `RangeError` unless `scale` is a positive safe integer and the rounded multiplier is a safe integer above `0`. Validate the multiplier against `min_target_multiplier` and `max_target_multiplier` in the UI; the SDK does not check those bounds.

## Result details

`BetResultEvent.game_details` includes:

- `payout_amount`
- `win`
- `roll_multiplier`
- `payout_multiplier`
- `target_multiplier`
- `actual_rtp`
