---
name: create-pvp-games
description: Use when building, reviewing, or fixing Sugar PvP game flows with @sugarcasino/sdk, including choosing the right PvP game specification, shared lobby or event-handling architecture, adding a supported PvP game, or PvP Coinflip create, join, cancel, lobby, parameter, object, or event work.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Build Sugar PvP game flows
  tags:
    - sugar
    - sui
    - sdk
    - pvp-games
---

# Create Sugar PvP games

This skill covers app code that imports `@sugarcasino/sdk` and works with PvP games. For MCP tools, use `sugar-mcp`.

## Default workflow

1. Identify the exact PvP game before choosing SDK builders, parameters, objects, or events.
2. Read that game's specification. The current one is `pvp-coinflip` ([references/pvp-coinflip.md](references/pvp-coinflip.md)): create, join, cancel, lobby, parameter and object reads, and event decoding.
3. For another PvP game, use its own specification when one exists. Do not adapt the coinflip builder, input shape, registry, or events to it.
4. Share lobby state, wallet ownership, coin metadata, serialization, and event display across the UI where useful. Keep transaction rules specific to each game.

## Gotchas

- Each PvP game is a separate on-chain flow with its own inputs, builders, state lifecycle, and events.
- `createGameBet` is only for standard games; do not route PvP transactions through it.
- Optional PvP transaction fields accept explicit `undefined`, including with `exactOptionalPropertyTypes`, with the same effect as omitting them.
- Use `client.sugar.getConfig().coins` for supported coin metadata and the connected wallet address as `owner`.
- Decode Move payloads with generated BCS helpers and game-specific SDK parsers.

## Implementation checklist

- The exact PvP game is identified and its specification was read.
- No PvP transaction goes through `createGameBet`.
- `owner` is the connected wallet address.
- Coin metadata comes from `client.sugar.getConfig().coins`.
- Event payloads are decoded with generated BCS helpers or game-specific SDK parsers.
