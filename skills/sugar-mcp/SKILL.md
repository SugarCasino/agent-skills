---
name: sugar-mcp
description: Install, configure, operate, or troubleshoot the @sugarcasino/mcp server, bundled MCP App, or plugin bundle for Sugar. Use when adding direct MCP configuration or installing the Codex, Claude Code, Cursor, or Antigravity plugin; reading config, live game metadata, wallet balances, coin objects, NFT V1 catalog/ownership, or referral rewards; building standard, PvP, referral-claim, NFT V1 mint, or SweetHouse transaction plans including Keno and Soccer; using read-only/build/dry-run/execute modes; pairing browser wallets; managing local session wallets; handling SuiNS owner inputs; or explaining MCP safety boundaries.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Operate the Sugar MCP server
  tags:
    - sugar
    - sui
    - mcp
    - transactions
---

# Sugar MCP

Use this skill for `@sugarcasino/mcp` operation. If the user is writing application code that imports `@sugarcasino/sdk`, use `installation`, `create-standard-games`, `create-pvp-games`, [sweethouse](../sweethouse/SKILL.md), [sugar-nft](../sugar-nft/SKILL.md), or [referrals](../referrals/SKILL.md) instead.

The MCP server uses `@sugarcasino/sdk` to read config, game metadata, balances, coin objects, NFTs, and referral rewards. It can build or dry-run unsigned transactions. Execution requires either explicit approval from a paired wallet or a local session wallet created by the user.

## Install or add the plugin

Use Node.js `^24.0.0 || ^26.0.0`. Run this command to add Sugar MCP to detected coding agents.

```bash
npx add-mcp @sugarcasino/mcp@beta --name sugar
```

Use manual stdio configuration only when the user needs to configure one MCP client explicitly or their environment does not support `add-mcp`:

```json
{
	"mcpServers": {
		"sugar": {
			"command": "npx",
			"args": ["-y", "@sugarcasino/mcp@beta"]
		}
	}
}
```

After a config change, ask the user to restart or reload the MCP client to start the server.

Sugar MCP is published under the npm `beta` tag. Keep `@beta` in these commands: `@latest` does not point to a release with the server yet.

Use the plugin bundle when the user wants marketplace installation or the bundled client integration. The package ships manifests for Codex, Claude Code, and Cursor, which register the version-pinned `@sugarcasino/mcp` stdio server through the bundled `.mcp.json`, and an Antigravity manifest, which reads the same server from `mcp_config.json`. The plugin server can sign and submit transactions with a local session wallet and opens local browser pages for wallet pairing.

For Codex, add the public Sugar marketplace from GitHub, then install the plugin:

```bash
codex plugin marketplace add SugarCasino/ts-sdks
codex plugin add sugar-mcp@sugar
```

The repository marketplace resolves the plugin at `packages/mcp/plugin`. In ChatGPT desktop or the Codex Plugins directory, install `sugar-mcp` from the `Sugar` source. Use a local path (`.` instead of `SugarCasino/ts-sdks`) only while developing unpublished changes in a checkout.

For Claude Code, add the public Sugar marketplace from GitHub and install the plugin. Inside an interactive session:

```text
/plugin marketplace add SugarCasino/ts-sdks
/plugin install sugar-mcp@sugar
```

From a shell, use `claude plugin marketplace add SugarCasino/ts-sdks` and `claude plugin install sugar-mcp@sugar`.

For Cursor, install through the Sugar repository marketplace at `https://github.com/SugarCasino/ts-sdks` and reload Cursor. Do not tell users to manually edit the generated plugin manifests or their version-pinned `.mcp.json` or `mcp_config.json`.

## Tool routing

Start with read tools when network, coin, package, or game support is unclear:

- `read_config`: inspect network, provider URL, NFT V1 package id, configured coins, and supported games.
- `read_game_metadata`: inspect one required game id's live on-chain parameters, package id, default or requested coin type, transaction surface, and support notes. Pass `ignoreCache: true` to refresh SDK-cached parameters.
- `list_nfts`: read the NFT V1 catalog and matching NFTs owned by one required address or SuiNS name. It returns display-friendly identifiers and NFT image URLs. MCP follows all ownership pages and reports an error for a missing or repeated nonterminal cursor.
- `get_wallet_balances`: list aggregate balances for the connected wallet, a local session wallet, or an explicit owner.
- `list_wallet_coins`: list paginated coin objects (`limit` 1 to 100, default 50) for the connected wallet, a local session wallet, or an explicit owner.
- `get_connection_status`: inspect paired browser-wallet connection state without exposing secrets.
- `get_session_wallet`: inspect the local session wallet public address, balances, and funding links. If setup is required, call `setup_session_wallet` when the user wants to start setup.
- `get_execution_status`: check the browser approval status for an execute-mode transaction request.
- `get_referral_commission`: simulate the commission claimable by one referrer for a selected or default coin type.
- `get_referral_level_up_usd_rewards`: simulate the USD level-up rewards claimable by one referrer.

Use transaction tools for supported on-chain games, referrals, NFT V1 minting, SweetHouse flows, and wallet setup flows. For modes, required fields, and input gotchas, read [references/transaction-tools.md](references/transaction-tools.md).

- `setup_session_wallet` opens the one-time setup flow in the local browser.
- `fund_session_wallet`
- `sugar_login`
- `sugar_logout`
- `build_coinflip_transaction`
- `build_keno_transaction`
- `build_limbo_transaction`
- `build_plinko_transaction`
- `build_range_transaction`
- `build_soccer_transaction`
- `build_wheel_transaction`
- `build_pvp_coinflip_create_transaction`
- `build_pvp_coinflip_join_transaction`
- `build_pvp_coinflip_cancel_transaction`
- `build_referral_commission_claim_transaction`
- `build_referral_level_up_usd_rewards_claim_transaction`
- `build_nft_v1_mint_transaction`
- `build_sweethouse_deposit_transaction`
- `build_sweethouse_redeem_request_transaction`
- `build_sweethouse_claim_own_redeem_request_after_delay_transaction`

Do not invent tools for unsupported games. Slots are backend-driven and are not exposed as an MCP transaction builder.

## Modes

Choose the mode that matches the user's request. For `read-only`, `build`, `dry-run`, and `execute` behavior, read [references/transaction-tools.md](references/transaction-tools.md).

Use `read_game_metadata` before showing or validating live stake limits, RTP, or Keno, Plinko, Soccer, or Wheel configuration. It requires `game`; use `read_config` instead for broad discovery.

Use `list_nfts` for read-only NFT V1 browsing. App-capable hosts render the catalog and owned NFTs in separate views; unsupported image URLs remain available as text.

Referral reads simulate the SDK's claim transaction without submitting it. They require `owner`. Commission reads and claims default to configured SUI. For USDC commissions, pass `config.sdk.coins.usdc.coinType` from `read_config` to both tools. Level-up USD rewards use configured USDC. A failed or unavailable claim simulation returns `referral.amount` as the base-unit string `"0"`. For SDK application integration or partner attribution, use [referrals](../referrals/SKILL.md).

SweetHouse tools build public pool deposits, staked-coin redeem requests, and delayed self-claims for existing redeem requests. Use `mode: "read-only"` to explain targets and required inputs without transaction bytes; build, dry-run, and execute modes require SDK-required fields. For SDK application integration, use [sweethouse](../sweethouse/SKILL.md).

Choose wallet tools based on how the user wants to sign. Use `sugar_login`, `sugar_logout`, and `get_connection_status` for paired browser-wallet approval flows. Use `setup_session_wallet`, `get_session_wallet`, and `fund_session_wallet` for a persistent local session wallet. For approval and session-wallet boundaries, read [references/wallets.md](references/wallets.md).

## Common inputs and game fields

For common MCP inputs, standard game fields, PvP Coinflip fields, NFT mint inputs, referral claim inputs, and SweetHouse fields, read [references/transaction-tools.md](references/transaction-tools.md).

## Gotchas

- Keep MCP usage read-only with respect to user assets unless the user explicitly requests `execute` mode or session-wallet setup/funding.
- Paired-wallet `execute` opens browser approval. Session-wallet `execute` signs and submits directly from the local session wallet key stored in the OS keychain, so use it only for a dedicated low-funded wallet the user intentionally set up. Read [references/wallets.md](references/wallets.md) for wallet-specific behavior.
- Use `read_config` before building when network, coin, NFT V1 package id, or supported games are uncertain.
- Pass partner attribution as top-level `partner` on standard game tools and PvP Coinflip create or join; do not set `metadata.partner` or `metadata.referrer`. Other tools reject `partner`.
- Each tool accepts only its documented inputs. An extra key, such as `partner` on a read or `config` on `sugar_login`, fails input validation as an unrecognized key; remove it and retry.
- When a call omits `network`, MCP uses the saved default network (set by the server `--network` option or the latest login), else testnet. Pass `network` explicitly whenever the target network matters. Session-wallet execution always requires an explicit `network`.
- `execute` mode, paired or session, rejects `config` and `providerUrl` and uses the trusted Sugar configuration and provider. Use `build` or `dry-run` to inspect a custom configuration.
- Use PvP tools for PvP Coinflip. Do not route PvP Coinflip through standard game builders.
- Use `read_game_metadata` before supplying any live game input or non-default `betCount`. It provides the valid Keno/Plinko/Wheel configs, Soccer configs/countries/shot zones, and limits used by MCP's on-chain maximum validation for Keno, Limbo, Plinko, Range, Soccer, and Wheel. For a natural-language Soccer country request, match the returned country name and pass its key as `countryId`; do not guess an ID or substitute an ISO code.
- For PvP join, expect live object reads while building or dry-running because the SDK resolves the current game stake from the game object.
- `list_nfts` is read-only. Use `build_nft_v1_mint_transaction` for NFT V1 mint plans, builds, dry-runs, or explicit execute-mode requests.
- Use `get_referral_commission` or `get_referral_level_up_usd_rewards` before presenting a claimable referral amount. Use the matching referral claim transaction tool only for a plan, build, dry-run, or explicit execute-mode request.
- Use SweetHouse transaction tools for public pool liquidity flows. Do not route deposits or redeem requests through standard game, referral, or NFT builders.
- Report tool errors with the missing field, unsupported config, network, or coin detail needed to retry.
- MCP sends operational telemetry: events can include the tool name, network, duration, and success or failure, with a random identifier per server process. They exclude tool arguments, results, errors, RPC URLs, wallet addresses, and approval links. Disable it with `--no-telemetry`, `SUGAR_MCP_TELEMETRY=0` in the server environment, or `{ telemetry: false }` for an embedded server. Restart the server after changing the setting.
- The server targets MCP 2026-07-28: modern clients send version and capabilities in each request's `_meta` and may call `server/discover` without initialization. Older clients can still use the initialization handshake. For embedded stdio startup, use `startSugarMcpServer()`; for programmatic integration, use `createSugarMcpServer()` and connect it through the MCP SDK 2 transport.
- When using the ext-apps 2 / MCP SDK 2 server, distinguish returned tool failures (`isError: true`) from rejected protocol requests. An unknown tool rejects with invalid params (`-32602`); refresh `tools/list` and use an advertised name. Schema-validation failures are tool errors, and Sugar handler failures include text and structured error details. Existing MCP Apps 1.x hosts remain compatible.
- Invalid SDK configuration (package/object ids, coin metadata, or missing price-info object ids) and invalid top-level partner values throw `TypeError`; correct the affected `config` or `partner` input before retrying.
- `providerUrl` must be a public HTTPS endpoint. MCP rejects localhost, loopback, private, link-local, and other reserved addresses, and host names that resolve to one; omit `providerUrl` to use the default provider.
