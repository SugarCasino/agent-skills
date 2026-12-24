---
name: create-pvp-games
description: Use when building, reviewing, or fixing Sugar PvP game flows with @sugarcasino/sdk, including choosing the right PvP game specification, shared lobby or event-handling architecture, adding a supported PvP game, or PvP Coinflip create, join, cancel, lobby, parameter, object, or event work. Use this whenever app code creates, joins, cancels, or lists player-versus-player Sugar matches, even if the user does not name the SDK.
license: MIT
metadata:
  author: sugar
  short-description: Build Sugar PvP game flows
  tags:
    - sugar
    - sui
    - sdk
    - pvp-games
---

# Create Sugar PvP games

## Default workflow

1. Identify the exact PvP game before choosing SDK builders, parameters, objects, or events.
2. Read that game's specification. Current specifications:
   - `pvp-coinflip`: [references/pvp-coinflip.md](references/pvp-coinflip.md) (create, join, cancel, lobby, parameter and object reads, event decoding).
3. For another PvP game, use its own specification when one exists. Do not adapt the coinflip builder, input shape, registry, or events to it.
4. Share UI concerns across games where useful: lobby state, wallet ownership, coin metadata, serialization, event display.
5. Keep transaction rules specific to each game.

## Routing

- `@sugarcasino/mcp` tools: `sugar-mcp`.

## Gotchas

- Each PvP game is a separate on-chain flow with its own inputs, builders, state lifecycle, and events.
- `createGameBet` is only for standard games. Do not route PvP transactions through it.
- Take supported coin metadata from `client.sugar.getConfig().coins`.
- Pass the connected wallet address as `owner`.
- Decode Move payloads with generated BCS helpers and game-specific SDK parsers.
- A transaction can execute and still fail on-chain without throwing. Check `result.$kind === 'FailedTransaction'` before showing success. The reason is in `result.FailedTransaction.status.error?.message`.

## Implementation checklist

- The exact PvP game is identified and its specification was read.
- No PvP transaction goes through `createGameBet`.
- `owner` is the connected wallet address.
- Coin metadata comes from `client.sugar.getConfig().coins`.
- Event payloads are decoded with generated BCS helpers or game-specific SDK parsers.
