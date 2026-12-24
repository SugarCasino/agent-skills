# Soccer

The player selects a Soccer configuration, country, and shot zone from live parameters.

## Inputs

Required:

- `configId: number`
- `countryId: number`: resolve the player's country name against `parameters.countries.contents[].value` and pass the matching entry's `key`.
- `shotZoneId: number`: one of the selected config's `shot_zone_ids`.

Optional:

- None.

Rules:

- If no country name matches, ask for clarification. Do not guess an id or substitute an ISO code.
- Validate the stake against the selected configuration's `min_stake` and `max_stake`. Fall back to the coin's game-wide bounds when the configuration range is unavailable.
- Keep the UI selection tied to the same parameter snapshot used for validation.

## Parameters

- `configs.contents`, each with its own `shot_zone_ids` and `shot_zone_multipliers`, in the same order
- `countries.contents`
- `max_number_of_shots`: maximum `betCount`

## Transaction

```ts
const tx = client.sugar.tx.createGameBet({
	game: 'soccer',
	owner,
	coinType,
	stake: 1_000_000_000n,
	configId,
	countryId,
	shotZoneId,
});
```

## Result details

`BetResultEvent.game_details` includes:

- `soccer_config`
- `outcome_code`
- `country_id`
- `shot_zone_id`
- `is_goal`
- `multiplier`
- `payout_amount`
- `draw_value`
