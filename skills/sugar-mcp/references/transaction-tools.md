# MCP transaction tools

## Modes

| Mode | Use when |
| --- | --- |
| `read-only` | The user needs a resolved plan without transaction bytes. |
| `build` | The user needs unsigned base64 bytes for a wallet or app to sign. |
| `dry-run` | The user needs raw and summarized Sui simulation data for the unsigned transaction. |
| `execute` | The user explicitly wants MCP to execute through paired browser-wallet approval or a local session wallet. |

The default mode is `build`, so pass `mode: "read-only"` explicitly for a plan. A read-only plan shows the target and required inputs and may omit transaction-required fields; build and dry-run need them. Only `execute` can lead to signing or submission through MCP. Only game and SweetHouse tools support `executionWallet: "session"`. NFT mint and referral claims require `owner` and use paired browser-wallet approval in execute mode.

App-capable clients may render the bundled Sugar Transaction Inspector UI. It only inspects results; signing and execution go through the wallet paths in [wallets.md](wallets.md). All tool responses should include text `content` and `structuredContent`.

Dry-run results decode Sugar events only from Sugar packages and drop look-alike events from other packages. If MCP cannot resolve the Sugar package addresses, it leaves those events out, explains why in `errors`, and retries on the next dry-run. A failed dry-run includes an `errors` array from the transaction status.

## Common inputs

- `network` is `testnet` or `mainnet`. When omitted, MCP uses the saved default network (set by the server `--network` option or the latest login), else `testnet`. If the saved credentials file is corrupt or unreadable, an omitted `network` returns an error asking to restore the file; passing `network` still works.
- `providerUrl` overrides the Sui gRPC endpoint for reads, `read-only`, `build`, and `dry-run`. It must be a public HTTPS endpoint: MCP rejects localhost and loopback, private, link-local, unspecified, or other reserved addresses, and host names that resolve to a private address. Omit it to use the default provider.
- `config` accepts SDK-style `packageIds`, `objectIds`, and coin-metadata overrides. Game, referral, and core packages default to `@suigar/*` MVR names (independent of the npm `@sugarcasino/*` scope) and accept overrides through `packageIds`, such as `config.packageIds.keno`. The `nftV1` package is configured per network. Put a custom price-info object id beside its coin as `coins.sui.priceInfoObjectId` or `coins.usdc.priceInfoObjectId`; singleton ids such as `sweetHouse` and `nftV1Factory` belong in `objectIds`.
- `config.coins.sui` and `config.coins.usdc` both accept partial `coinType`, `decimals`, and `priceInfoObjectId` overrides. `decimals` is an integer from 0 through 255. Programmatic inputs drop nested `undefined` fields before SDK validation and preserve concrete values such as `decimals: 0`; JSON callers should omit absent fields. When both aliases resolve to the same Move type, their decimals and price-info object ids must agree.
- Invalid package or object ids, coin metadata (`coinType`, `decimals`, or `priceInfoObjectId`), missing price-info object ids, and invalid top-level `partner` values throw `TypeError`. Correct the affected override or partner before retrying.
- `owner` accepts a Sui address, SuiNS name, or SuiNS subname in build, dry-run, paired-wallet execute, NFT, wallet, SweetHouse, and referral reads.
- Game and SweetHouse tools default to the SDK-configured SUI coin type.
- `amount`, `stake`, and `cashStake` are currency amounts such as `1` or `1.5`, not base units: `stake: 1` means one whole coin, whereas the SDK takes base units (`1_000_000_000n` for one SUI). Use plain decimal strings for exact values (`"1.5"`). For a nine-decimal coin, numeric `1e-9` and the string `"0.000000001"` both mean one base unit.
- `gasBudget` is in MIST.
- `executionWallet`, on game and SweetHouse tools in execute mode, is `"connected"` (browser approval) or `"session"` (local session wallet signs and submits).
- `sessionWalletId` selects a named local session wallet where supported and defaults to the first wallet.
- `metadata`, where accepted, takes JSON-compatible strings, numbers, or booleans. Send large integers as strings.
- `useGasCoin` overrides Mysten's default coin intent on tools that source native SUI coins: native SUI bets, NFT V1 mint, and SweetHouse deposit. PvP Coinflip cancel and SweetHouse redeem and claim do not accept it.
- Do not pass explicit coin object ids. MCP uses the public SDK transaction builders.

## Standard game tools

- `build_coinflip_transaction`: `owner`, `stake`, `side`
- `build_keno_transaction`: `owner`, `stake`, `configId`, `picks`
- `build_limbo_transaction`: `owner`, `stake`, `targetMultiplier`
- `build_plinko_transaction`: `owner`, `stake`, `configId`
- `build_range_transaction`: `owner`, `stake`, `leftPoint`, `rightPoint`, optional `outOfRange`
- `build_soccer_transaction`: `owner`, `stake`, `configId`, `countryId`, `shotZoneId`
- `build_wheel_transaction`: `owner`, `stake`, `configId`

Take Keno, Plinko, and Wheel configs, Soccer configs, countries, and shot zones, Range bounds, and stake limits from `read_game_metadata`. MCP rejects `betCount` above the on-chain maximum for Keno, Limbo, Plinko, Range, Soccer, and Wheel; Coinflip publishes no maximum. For Keno, use `max_number_of_games` from the configuration matching the requested `configId` and wager coin. For Soccer, take `configId` from `parameters.configs` and `shotZoneId` from that config's `shot_zone_ids`. For a natural-language Soccer country, match the country name in `parameters.countries.contents[].value` and pass its `key` as `countryId`; do not guess an id or substitute an ISO code.

Review `stake`, `cashStake`, and `betCount` in the summary. `stake` is the wager amount. `cashStake` is the wallet's contribution to it, with gas counted separately. `betCount` is the number of bets placed, defaults to `1`, and appears on approval pages and in the inspector. Simulated balance changes and event amounts with unknown precision are labeled in base units; gas uses SUI precision. MCP advertises spend-capable tools as destructive. In build mode, the server decodes the sender, gas, object inputs, and Move calls from the unsigned bytes, and the tool supplies the game-specific display inputs.

## PvP Coinflip tools

- `build_pvp_coinflip_create_transaction`: `owner`, `stake`, `creatorSide`, optional `isPrivate`
- `build_pvp_coinflip_join_transaction`: `owner`, `gameId`, optional `coinType`, optional `maxStake` (required for session execution)
- `build_pvp_coinflip_cancel_transaction`: `owner`, `gameId`, optional `coinType` (no `partner`, `metadata`, or `useGasCoin`)

Create uses the MCP field `creatorSide`; the SDK builder receives it as `side`. For join and cancel, pass the selected lobby's exact `coin_type` as `coinType`. Cancel and delayed SweetHouse claims take no currency amount, so they can use pool coins outside the two configured aliases. Joining requires configured price information.

When building or dry-running a join, the SDK reads the game object to resolve the live stake. Set `maxStake` to the player's authorized maximum in lobby currency units, as a decimal string such as `"1.5"` for 1.5 USDC. The cap excludes gas, and MCP rejects the join if the live stake exceeds it. A session-wallet join without `maxStake` returns a tool error with structured `errors`.

## NFT, referral, and SweetHouse tools

- `build_nft_v1_mint_transaction`: `owner`, `specId`, optional `maxPrice`, optional `gasBudget`, optional `useGasCoin`
- `build_referral_commission_claim_transaction`: `owner`, optional `coinType`
- `build_referral_level_up_usd_rewards_claim_transaction`: `owner`
- `build_sweethouse_deposit_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`, optional `useGasCoin`
- `build_sweethouse_redeem_request_transaction`: `owner`, `amount`, optional `coinType`, optional `gasBudget`
- `build_sweethouse_claim_own_redeem_request_after_delay_transaction`: `owner`, `requestId`, optional `coinType`, optional `gasBudget`

NFT V1 minting resolves the selected spec's SUI price from the configured NFT factory at build time. Pass `maxPrice` as a non-negative integer string in MIST, such as `"1000000000"` for 1 SUI, to reject a mint whose live price exceeds the cap. The cap excludes gas.

Referral claim builders transfer the claimed coin to `owner`. The level-up claim plan reports `referral::claim_referrer_level_up_usd_rewards_v2` in the resolved referral package.

SweetHouse delayed claim `requestId` must be a Sui object id, and the signer must be the request creator.
