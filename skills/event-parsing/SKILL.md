---
name: event-parsing
description: Use when parsing Sugar SDK events or raw generated numeric values, such as decoding BetResultEvent.game_details, using parseSugarEvent, parseGameEvent, or parseGameDetails, reading PvP Coinflip, SweetHouse redeem, or referral claim events with generated BCS helpers, or safely converting raw Move float and i64 values. Use this whenever app code reads Sugar transaction events or shows bet outcomes, even if the user only asks to display a result.
license: MIT
metadata:
  author: sugar
  short-description: Parse Sugar events
  tags:
    - sugar
    - sui
    - sdk
    - events
---

# Sugar event parsing

## Default workflow

1. Read [references/events.md](references/events.md) for imports, allowlist rules, return shapes, and code examples.
2. Confirm the event source includes BCS bytes when the payload needs decoding.
3. Prefer `parseSugarEvent(event)` for supported game events. Standard game and PvP bet results share this path.
4. Pass `{ packageIds }` with trusted Sugar package addresses when events come from transactions the app did not build.
5. Use generated BCS helpers when the app needs a specific event payload. SweetHouse redeem and referral claim events are not game events and need their generated helpers, such as `client.sugar.bcs.RedeemRequestCreatedEvent`.
6. Use `parseGameDetails({ game, gameDetails })` to decode `BetResultEvent.game_details` manually.
7. Use the raw Move numeric guards only for generated BCS values that did not come from an SDK-normalized read.
8. Isolate parse failures per event, because malformed supported payloads can throw.

## Routing

- SDK setup only: `installation` first.
- `@sugarcasino/mcp` tool output: `sugar-mcp`.

## Gotchas

- Use public SDK utilities and generated BCS helpers.
- Do not hand-decode `BetResultEvent.game_details`.
- To read the game of a `BetResultEvent` from its type alone, use `parseBetResultWitness(eventType)` from `@sugarcasino/sdk/utils`. It returns `{ game, address }` from the first type argument, or `null`. Do not parse the witness type argument yourself, and do not trust the event's `module`, which the calling transaction chooses.
- Do not copy SDK numeric struct guards into app code.
- `client.sugar.getGameParameters()` already returns generated Move float fields as JavaScript numbers. Do not apply raw numeric guards to them.
- Parsed `u64` and `u128` game detail values are `bigint` to preserve precision. Convert them to strings or decimal values for display.

## Implementation checklist

- The event source includes BCS bytes.
- Events from transactions the app did not build are parsed with trusted `packageIds`.
- A parse failure affects only its own event.
- `bigint` values are converted before display.
