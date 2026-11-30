# MCP transaction tools specification

Use this specification for `@sugarcasino/mcp` transaction routing, modes, common inputs, and game-specific fields.

## Modes

Choose the mode that matches the user's request:

| Mode | Use when |
| --- | --- |
| `read-only` | The user needs a resolved plan without transaction bytes. |
| `build` | The user needs unsigned base64 bytes for a wallet or app to sign. |
| `dry-run` | The user needs raw and summarized Sui simulation data for the unsigned transaction. |
| `execute` | The user explicitly wants MCP to execute through paired browser-wallet approval or a local session wallet. |

The default mode is `build`; pass `mode: "read-only"` explicitly for a plan without bytes. Read-only plans may omit transaction-required fields; build and dry-run need them. Only game and SweetHouse tools support `executionWallet: "session"`; NFT mint and referral claims execute through paired browser-wallet approval and still require `owner`.

App-capable clients may render the bundled Sugar Transaction Inspector UI. The App inspects results; signing and execution occur through the wallet paths described below. All tool responses should include text `content` and `structuredContent`.

## Common inputs

- `network` defaults to `testnet`; only `testnet` and `mainnet` are supported.
- `providerUrl` can override the Sui gRPC endpoint.
- `config` accepts SDK-style `packageIds`, `objectIds`, and coin-metadata overrides. Game, referral, and core packages currently use `@suigar/*` MVR names by default (independent of the npm `@sugarcasino/*` scope), and accept explicit overrides through `packageIds`. The `nftV1` package is configured per network. The MCP schema omits `config.packageIds.keno`, even though the SDK supports that override; do not pass it to MCP tools. Put a custom price-info object id beside its coin as `coins.sui.priceInfoObjectId` or `coins.usdc.priceInfoObjectId`; singleton ids such as `sweetHouse` and `nftV1Factory` belong in `objectIds`.
- `partner` is a top-level partner wallet address forwarded through `sugar({ partner })`.
- Invalid package/object ids, coin metadata (`coinType`, `decimals`, or `priceInfoObjectId`), missing price-info object ids, and invalid top-level partner values throw `TypeError`. Correct the affected override or partner before retrying.
- `owner` accepts a Sui address, SuiNS name, or SuiNS subname in build, dry-run, paired-wallet execute, NFT, wallet, SweetHouse, and referral reads.
- `coinType` defaults to the SDK-configured SUI coin type.
- `amount`, `stake`, and `cashStake` are currency amounts, such as `1` or `1.5`, not base units. Use decimal strings for exact values (`"1.5"`); `stake: 1` means one whole coin, whereas the SDK takes base units (`1_000_000_000n` for one SUI).
- Both `config.coins.sui` and `config.coins.usdc` accept partial `coinType`, `decimals`, and `priceInfoObjectId` overrides. Programmatic inputs omit nested `undefined` fields before SDK validation; concrete values such as `decimals: 0` are preserved. JSON callers should omit absent fields.
- `gasBudget` is in MIST.
- On game and SweetHouse tools, `executionWallet` is `"connected"` or `"session"` for execute mode. `"connected"` opens browser approval; `"session"` signs and submits with the local session wallet.
- `sessionWalletId` selects a named local session wallet when supported and defaults to the first wallet.

For game and SweetHouse tools using `mode: "execute"` with `executionWallet: "session"`, omit `config` and `providerUrl` to use the trusted defaults. See [wallets.md](wallets.md) for signing checks and browser approval limits.

Transaction tools that accept `metadata` require JSON-compatible strings, numbers, or booleans. Send large integer metadata values as strings.

`useGasCoin` is for transaction tools that source native SUI coins, including native SUI bets, NFT V1 mint, and SweetHouse deposit, when overriding Mysten's default coin intent behavior. PvP Coinflip cancel and SweetHouse redeem/claim flows do not accept `useGasCoin`.

Do not pass explicit coin object ids. The MCP package uses public SDK transaction builders.

## Standard game tools

- `build_coinflip_transaction`: `owner`, `stake`, `side`
- `build_keno_transaction`: `owner`, `stake`, `configId`, `picks`
- `build_limbo_transaction`: `owner`, `stake`, `targetMultiplier`
- `build_plinko_transaction`: `owner`, `stake`, `configId`
- `build_range_transaction`: `owner`, `stake`, `leftPoint`, `rightPoint`, optional `outOfRange`
- `build_soccer_transaction`: `owner`, `stake`, `configId`, `countryId`, `shotZoneId`
- `build_wheel_transaction`: `owner`, `stake`, `configId`

Use `read_game_metadata` before showing or validating live stake limits, RTP, Keno/Plinko/Wheel configs, Soccer configs/countries/shot zones, Range bounds, or non-default `betCount`. MCP rejects `betCount` above the on-chain maximum for Limbo, Plinko, Range, Soccer, and Wheel. Coinflip does not publish a maximum. Keno publishes `max_number_of_games`, but the MCP bet-count limit table does not include Keno. Validate Keno counts against live parameters before building; do not rely on MCP to reject an excessive count.

For natural-language Soccer country requests, match the returned country name in `parameters.countries.contents[].value` and pass its `key` as `countryId`; do not guess an ID or substitute an ISO code.

## PvP Coinflip tools

- `build_pvp_coinflip_create_transaction`: `owner`, `stake`, `creatorSide`, optional `isPrivate`
- `build_pvp_coinflip_join_transaction`: `owner`, `gameId`, optional `coinType`, and `maxStake` (required for session execution)
- `build_pvp_coinflip_cancel_transaction`: `owner`, `gameId`, optional `coinType`

PvP Coinflip create uses the MCP field name `creatorSide`; the SDK builder receives that value as `side`. PvP Coinflip cancel does not accept `metadata` or `useGasCoin`.

For PvP join, expect live object reads while building or dry-running because the SDK resolves the current game stake from the game object.

## NFT, referral, and SweetHouse tools

- `build_nft_v1_mint_transaction`: `owner`, `specId`, optional `gasBudget`, optional `useGasCoin`
- `build_referral_commission_claim_transaction`: `owner`, optional `coinType`
- `build_referral_level_up_usd_rewards_claim_transaction`: `owner`
- `build_sweethouse_deposit_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`, optional `useGasCoin`
- `build_sweethouse_redeem_request_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`
- `build_sweethouse_claim_own_redeem_request_after_delay_transaction`: `owner`, `requestId`, optional `coinType`, optional `gasBudget`

NFT V1 minting resolves the selected spec's SUI price from the configured NFT factory when building.

Set the PvP join `maxStake` to the player's authorized maximum in the selected currency. Read the resolved lobby stake in the summary. NFT mint price caps are available through the TypeScript SDK's `maxPrice` option.

For standard wagers, review both `stake` and `cashStake` in the summary. The latter is the wallet contribution. Simulated balance changes for assets with unknown decimals are reported in base units.

Referral claim builders transfer the claimed coin to `owner`. Use `get_referral_commission` or `get_referral_level_up_usd_rewards` before presenting claimable amounts.

SweetHouse tools support `mode: "read-only"` to explain targets and required inputs without transaction bytes; build, dry-run, and execute modes require SDK-required fields. SweetHouse delayed claim `requestId` must be a Sui object id, and the signer must be the request creator.
