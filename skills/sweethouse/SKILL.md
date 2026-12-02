---
name: sweethouse
description: Use when building, reviewing, or fixing Sugar SweetHouse public pool flows with @sugarcasino/sdk, such as deposits that mint staked coins, redeem requests from staked coins, delayed claims of your own redeem request, or decoding redeem events, kept separate from game, PvP, referral, NFT, and MCP APIs.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Build SweetHouse pool flows
  tags:
    - sugar
    - sui
    - sdk
    - sweethouse
---

# Sugar SweetHouse

Use this skill for application code that imports `@sugarcasino/sdk` and builds SweetHouse public pool transactions. If the SDK client is not configured yet, use `installation` first. For `@sugarcasino/mcp` tools, use `sugar-mcp` instead.

## Default workflow

1. Confirm the client is extended with `sugar()` for the intended network.
2. Take coin types, decimals, and `objectIds.sweetHouse` from `client.sugar.getConfig()` when the UI or diagnostics need them.
3. Build the transaction with one of the three builders. [references/public-pool.md](references/public-pool.md) has the inputs, examples, staked-coin behavior, and redeem event parsing for each:
   - `client.sugar.tx.sweetHouse.deposit(options)`
   - `client.sugar.tx.sweetHouse.redeemRequest(options)`
   - `client.sugar.tx.sweetHouse.claimOwnRedeemRequestAfterDelay(options)`
4. Submit, or serialize only if the wallet or transport layer needs unsigned bytes.
5. Decode `client.sugar.bcs.RedeemRequestCreatedEvent` when the app needs the new redeem request id.

## Gotchas

- Do not hand-write `core::sweethouse` Move calls. Do not route deposits, redeem requests, or delayed claims through `client.sugar.tx.createGameBet` or the referral or NFT builders.
- Pass pool liquidity as `amount`. The `stake` field belongs to game bets.
- Convert decimal UI amounts to base units before calling a builder, and use `bigint` once values leave the UI layer. `amount` accepts a `bigint` or a safe integer `number` from `0` through `2^64 - 1`. Strings and other types throw `TypeError`; fractional, unsafe, negative, or larger values throw `RangeError`.
- Do not hard-code network-specific SweetHouse ids or duplicate supported coin metadata unless the runtime config requires it.
- Only `deposit` accepts `useGasCoin`.

## Implementation checklist

- `sugar()` is registered for the intended network.
- The builder matches the action, and its inputs were checked in [references/public-pool.md](references/public-pool.md).
- Pool amounts are passed as `amount` in base units.
- `useGasCoin` appears only on deposits.
- The SweetHouse id comes from SDK config.
