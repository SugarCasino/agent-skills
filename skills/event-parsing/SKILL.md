---
name: event-parsing
description: Use when parsing Sugar SDK events or raw generated numeric values, such as decoding BetResultEvent.game_details, using parseSugarEvent, parseGameEvent, or parseGameDetails, reading PvP Coinflip, SweetHouse redeem, or referral claim events with generated BCS helpers, or safely converting raw Move float and i64 values.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Parse Sugar events
  tags:
    - sugar
    - sui
    - sdk
    - events
---

# Sugar event parsing

This skill covers application code that imports `@sugarcasino/sdk` and parses Sugar events or raw generated numeric structs. For SDK setup alone, use `installation` first. For `@sugarcasino/mcp` tool output, use `sugar-mcp`.

Use public SDK utilities and generated BCS helpers.

## Default workflow

1. Confirm the event source includes BCS bytes when the payload needs decoding.
2. Prefer `parseSugarEvent(event)` for supported game events; standard game and PvP bet results share this path. Pass `{ packageIds }` with trusted Sugar package addresses when events come from transactions the app did not build.
3. Use generated BCS helpers when the app needs a specific event payload. SweetHouse redeem and referral claim events are not game events and need their generated helpers, such as `client.sugar.bcs.RedeemRequestCreatedEvent`.
4. Use `parseGameDetails({ game, gameDetails })` to decode `BetResultEvent.game_details` manually.
5. Use the raw Move numeric guards only for generated BCS values that did not come from an SDK-normalized read.
6. Isolate parse failures per event, because malformed supported payloads can throw.

[references/events.md](references/events.md) has the imports, allowlist rules, return shapes, and code examples.

## Gotchas

- Do not hand-decode `BetResultEvent.game_details` or copy SDK numeric struct guards into app code.
- `client.sugar.getGameParameters()` already returns generated Move float fields as JavaScript numbers, so they need no raw numeric guards.
- Parsed `u64` and `u128` game detail values are `bigint` to preserve precision. Convert them to strings or decimal values for display.

## Implementation checklist

- The event source includes BCS bytes.
- Events from transactions the app did not build are parsed with trusted `packageIds`.
- A parse failure affects only its own event.
- `bigint` values are converted before display.
