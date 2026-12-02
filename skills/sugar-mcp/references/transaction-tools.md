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

The default mode is `build`. Pass `mode: "read-only"` explicitly for a plan without bytes. The transaction inspector shows the target and required inputs for a read-only game plan. Read-only plans may omit transaction-required fields. Build and dry-run need those fields. Only `execute` can lead to signing or submission through MCP. Only game and SweetHouse tools support `executionWallet: "session"`. NFT mint and referral claims require `owner` and use paired browser-wallet approval in execute mode.

App-capable clients may render the bundled Sugar Transaction Inspector UI. The App inspects results; signing and execution occur through the wallet paths described below. All tool responses should include text `content` and `structuredContent`.

Dry-run results decode Sugar events only when they come from Sugar packages; look-alike events from other packages are dropped. If MCP cannot resolve the Sugar package addresses, those events are left out and `errors` explains why; the next dry-run retries. A failed dry-run includes an `errors` array from the transaction status.

## Common inputs

- `network` is `testnet` or `mainnet`. When omitted, MCP uses the saved default network (set by the server `--network` option or the latest login), else `testnet`. If the saved credentials file is corrupt or unreadable, an omitted `network` returns an error asking to restore the file; passing `network` still works. Session-wallet execution requires an explicit `network`.
- `providerUrl` can override the Sui gRPC endpoint for reads, `read-only`, `build`, and `dry-run`. It must use HTTPS. MCP rejects hosts that are localhost or a loopback, private, link-local, unspecified, or other reserved address, and host names that resolve to a private address.
- `config` accepts SDK-style `packageIds`, `objectIds`, and coin-metadata overrides. Game, referral, and core packages currently use `@suigar/*` MVR names by default (independent of the npm `@sugarcasino/*` scope), and accept explicit overrides through `packageIds`. The `nftV1` package is configured per network. Use `config.packageIds.keno` to override the Keno package. Put a custom price-info object id beside its coin as `coins.sui.priceInfoObjectId` or `coins.usdc.priceInfoObjectId`; singleton ids such as `sweetHouse` and `nftV1Factory` belong in `objectIds`.
- `partner` is a top-level partner wallet address forwarded through `sugar({ partner })`. Only standard game tools and PvP Coinflip create and join accept it.
- `execute` mode, paired or session, rejects `config` and `providerUrl`. Use `build` or `dry-run` to inspect a custom configuration.
- Inputs not listed for a tool fail validation as unrecognized keys.
- Invalid package/object ids, coin metadata (`coinType`, `decimals`, or `priceInfoObjectId`), missing price-info object ids, and invalid top-level partner values throw `TypeError`. Correct the affected override or partner before retrying.
- `owner` accepts a Sui address, SuiNS name, or SuiNS subname in build, dry-run, paired-wallet execute, NFT, wallet, SweetHouse, and referral reads.
- Game and SweetHouse tools default to the SDK-configured SUI coin type. Commission reads and claims also default to configured SUI. Pass configured USDC explicitly for USDC commissions.
- `amount`, `stake`, and `cashStake` are currency amounts, such as `1` or `1.5`, not base units. Use decimal strings for exact values (`"1.5"`); `stake: 1` means one whole coin, whereas the SDK takes base units (`1_000_000_000n` for one SUI). For a nine-decimal coin, numeric `1e-9` and the decimal string `"0.000000001"` both represent one base unit. String inputs use plain decimal notation.
- Both `config.coins.sui` and `config.coins.usdc` accept partial `coinType`, `decimals`, and `priceInfoObjectId` overrides. Set `decimals` to an integer from 0 through 255. Programmatic inputs omit nested `undefined` fields before SDK validation, and concrete values such as `decimals: 0` are preserved. When both aliases resolve to the same Move type, their decimals and price-info object IDs must agree. JSON callers should omit absent fields.
- `gasBudget` is in MIST.
- On game and SweetHouse tools, `executionWallet` is `"connected"` or `"session"` for execute mode. `"connected"` opens browser approval; `"session"` signs and submits with the local session wallet.
- `sessionWalletId` selects a named local session wallet when supported and defaults to the first wallet.

For game and SweetHouse tools using `mode: "execute"` with `executionWallet: "session"`, pass `network` and omit `config` and `providerUrl`. See [wallets.md](wallets.md) for signing checks and browser approval limits.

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

Use `read_game_metadata` before showing or validating live stake limits, RTP, Keno/Plinko/Wheel configs, Soccer configs/countries/shot zones, Range bounds, or non-default `betCount`. MCP rejects `betCount` above the on-chain maximum for Keno, Limbo, Plinko, Range, Soccer, and Wheel. Coinflip does not publish a maximum. For Keno, use `max_number_of_games` from the configuration matching the requested `configId` and wager coin.

For natural-language Soccer country requests, match the returned country name in `parameters.countries.contents[].value` and pass its `key` as `countryId`; do not guess an ID or substitute an ISO code.

For standard wagers, review `stake`, `cashStake`, and `betCount` in the summary. `stake` is the wager amount. `cashStake` is the wallet's contribution to it, with gas accounted for separately. `betCount` is the number of bets the request places and defaults to `1`; approval pages and the inspector show it. Simulated balance changes and event amounts with unknown precision are labeled in base units. Gas uses SUI precision. MCP advertises spend-capable tools as destructive. In build mode, the server decodes the sender, gas, object inputs and Move calls from the unsigned bytes. The tool supplies the game-specific display inputs.

## PvP Coinflip tools

- `build_pvp_coinflip_create_transaction`: `owner`, `stake`, `creatorSide`, optional `isPrivate`
- `build_pvp_coinflip_join_transaction`: `owner`, `gameId`, optional `coinType`, and optional `maxStake` (required for session execution)
- `build_pvp_coinflip_cancel_transaction`: `owner`, `gameId`, optional `coinType` (no `partner`)

PvP Coinflip create uses the MCP field name `creatorSide`; the SDK builder receives that value as `side`. Pass the selected lobby’s exact coin type to cancel. Cancellation and delayed SweetHouse claims can use pool coins outside the two configured aliases because they take no currency amount. Joining requires configured price information. PvP Coinflip cancel does not accept `metadata` or `useGasCoin`.

For PvP join, the SDK resolves the live stake from the game object. Pass the selected lobby’s `coin_type` as `coinType`. Set `maxStake` to the player's authorized maximum in lobby currency units, using a decimal string such as `"1.5"` for 1.5 USDC. The cap excludes gas. MCP rejects a join if the live stake exceeds the supplied cap. A session-wallet join without `maxStake` returns a tool error with structured `errors`.

## NFT, referral, and SweetHouse tools

- `build_nft_v1_mint_transaction`: `owner`, `specId`, optional `maxPrice`, optional `gasBudget`, optional `useGasCoin`
- `build_referral_commission_claim_transaction`: `owner`, optional `coinType`
- `build_referral_level_up_usd_rewards_claim_transaction`: `owner`
- `build_sweethouse_deposit_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`, optional `useGasCoin`
- `build_sweethouse_redeem_request_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`
- `build_sweethouse_claim_own_redeem_request_after_delay_transaction`: `owner`, `requestId`, optional `coinType`, optional `gasBudget`

NFT V1 minting resolves the selected spec's SUI price from the configured NFT factory when building. Pass `maxPrice` as a non-negative integer string in MIST, such as `"1000000000"` for 1 SUI, to reject a mint whose live price exceeds the cap. The cap excludes gas.

Referral claim builders transfer the claimed coin to `owner`. Use `get_referral_commission` or `get_referral_level_up_usd_rewards` before presenting claimable amounts. The level-up claim plan reports `referral::claim_referrer_level_up_usd_rewards_v2` in the resolved referral package.

SweetHouse tools support `mode: "read-only"` to explain targets and required inputs without transaction bytes; build, dry-run, and execute modes require SDK-required fields. SweetHouse delayed claim `requestId` must be a Sui object id, and the signer must be the request creator.
