---
name: sugar-mcp
description: Use when installing, configuring, operating, or troubleshooting the @sugarcasino/mcp server, its bundled MCP App, or its Codex, Claude Code, Cursor, or Antigravity plugin, including reading config, live game metadata, wallet balances, coin objects, NFT V1 catalog and ownership, or referral rewards; building standard, PvP, referral-claim, NFT V1 mint, or SweetHouse transaction plans (Keno and Soccer included); choosing read-only, build, dry-run, or execute mode; pairing browser wallets; managing local session wallets; passing SuiNS owners; or explaining MCP safety boundaries.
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

For application code that imports `@sugarcasino/sdk`, use `installation`, `create-standard-games`, `create-pvp-games`, [sweethouse](../sweethouse/SKILL.md), [sugar-nft](../sugar-nft/SKILL.md), or [referrals](../referrals/SKILL.md) instead.

The MCP server uses `@sugarcasino/sdk` to read config, game metadata, balances, coin objects, NFTs, and referral rewards, and to build or dry-run unsigned transactions. Execution requires explicit approval from a paired wallet or a local session wallet the user created.

## Default workflow

1. Install the server with `add-mcp`, a manual stdio configuration, or the [plugin bundle](#plugin-bundle).
2. Confirm network, coins, NFT V1 package id, and game support with the [read tools](#read-tools).
3. Pick the builder for the flow from [Transaction and wallet tools](#transaction-and-wallet-tools), and its mode and required fields from [references/transaction-tools.md](references/transaction-tools.md).
4. Report tool errors with the missing field, unsupported config, network, owner, or coin detail needed to retry.

## Install

Use Node.js `^24.0.0 || ^26.0.0`. This command adds Sugar MCP to detected coding agents:

```bash
npx add-mcp @sugarcasino/mcp@beta --name sugar
```

Use manual stdio configuration only when the user needs to configure one MCP client explicitly or `add-mcp` does not support their environment:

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

After a config change, ask the user to restart or reload the MCP client.

### Plugin bundle

Use the plugin bundle when the user wants marketplace installation or the bundled client integration. Its Codex, Claude Code, and Cursor manifests register the version-pinned `@sugarcasino/mcp` stdio server through the bundled `.mcp.json`; the Antigravity manifest reads the same server from `mcp_config.json`. The plugin server can sign and submit with a local session wallet and opens local browser pages for wallet pairing.

Codex, from the public GitHub marketplace:

```bash
codex plugin marketplace add SugarCasino/ts-sdks
codex plugin add sugar-mcp@sugar
```

The repository marketplace resolves the plugin at `packages/mcp/plugin`. In ChatGPT desktop or the Codex Plugins directory, install `sugar-mcp` from the `Sugar` source. Use a local path (`.` instead of `SugarCasino/ts-sdks`) only while developing unpublished changes in a checkout.

Claude Code, from the same GitHub marketplace, inside an interactive session:

```text
/plugin marketplace add SugarCasino/ts-sdks
/plugin install sugar-mcp@sugar
```

From a shell, use `claude plugin marketplace add SugarCasino/ts-sdks` and `claude plugin install sugar-mcp@sugar`.

Cursor: install through the Sugar repository marketplace at `https://github.com/SugarCasino/ts-sdks` and reload Cursor.

## Read tools

Start with these when network, coin, NFT V1 package id, or game support is unclear:

- `read_config`: network, provider URL, NFT V1 package id, configured coins, and supported games.
- `read_game_metadata`: one game's live on-chain parameters, package id, default or requested coin type, transaction surface, and support notes. `game` is required. Pass `ignoreCache: true` to refresh SDK-cached parameters. Call it before showing stake limits, RTP, or game configs, and before supplying any live game input or a non-default `betCount`; use `read_config` for broad discovery.
- `list_nfts`: the NFT V1 catalog plus matching NFTs owned by one required address or SuiNS name, with display-friendly identifiers and image URLs. It is read-only. MCP follows all ownership pages and errors on a missing or repeated nonterminal cursor. App-capable hosts render the catalog and owned NFTs in separate views; unsupported image URLs remain available as text.
- `get_wallet_balances`: aggregate balances for the connected wallet, a local session wallet, or an explicit owner.
- `list_wallet_coins`: paginated coin objects (`limit` 1 to 100, default 50) for the same wallets.
- `get_connection_status`: paired browser-wallet state, without secrets.
- `get_session_wallet`: the local session wallet's public address, balances, and funding links.
- `get_execution_status`: browser approval status for an execute-mode request.
- `get_referral_commission`: simulated commission claimable by one referrer for a selected or default coin type.
- `get_referral_level_up_usd_rewards`: simulated USD level-up rewards claimable by one referrer.

Referral reads simulate the SDK claim transaction without submitting it and require `owner`. Commission reads and claims default to configured SUI; for USDC commissions, pass `config.sdk.coins.usdc.coinType` from `read_config` to both tools. Level-up USD rewards use configured USDC. A failed or unavailable simulation returns `referral.amount` as the base-unit string `"0"`.

## Transaction and wallet tools

Modes, required fields, and input rules for every builder are in [references/transaction-tools.md](references/transaction-tools.md). Paired-wallet and session-wallet behavior is in [references/wallets.md](references/wallets.md).

- Standard games: `build_coinflip_transaction`, `build_keno_transaction`, `build_limbo_transaction`, `build_plinko_transaction`, `build_range_transaction`, `build_soccer_transaction`, `build_wheel_transaction`
- PvP Coinflip: `build_pvp_coinflip_create_transaction`, `build_pvp_coinflip_join_transaction`, `build_pvp_coinflip_cancel_transaction`
- Referrals: `build_referral_commission_claim_transaction`, `build_referral_level_up_usd_rewards_claim_transaction`
- NFT V1: `build_nft_v1_mint_transaction`
- SweetHouse public pool (deposits, staked-coin redeem requests, delayed self-claims): `build_sweethouse_deposit_transaction`, `build_sweethouse_redeem_request_transaction`, `build_sweethouse_claim_own_redeem_request_after_delay_transaction`
- Paired browser wallet: `sugar_login`, `sugar_logout`
- Local session wallet: `setup_session_wallet` (opens the one-time setup flow in the local browser), `fund_session_wallet`

Slots are backend-driven and have no MCP transaction builder.

## Server behavior

- MCP sends operational telemetry: tool name, network, duration, and success or failure, with a random identifier per server process. It excludes tool arguments, results, errors, RPC URLs, wallet addresses, and approval links. Disable it with `--no-telemetry`, `SUGAR_MCP_TELEMETRY=0` in the server environment, or `{ telemetry: false }` for an embedded server, then restart the server.
- The server targets MCP 2026-07-28. Modern clients send version and capabilities in each request's `_meta` and may call `server/discover` without initialization; older clients can still use the initialization handshake. For embedded stdio startup, use `startSugarMcpServer()`. For programmatic integration, use `createSugarMcpServer()` and connect it through the MCP SDK 2 transport.
- With the ext-apps 2 / MCP SDK 2 server, returned tool failures (`isError: true`) differ from rejected protocol requests. An unknown tool rejects with invalid params (`-32602`); refresh `tools/list` and use an advertised name. Schema-validation failures are tool errors, and Sugar handler failures include text and structured error details. Existing MCP Apps 1.x hosts remain compatible.

## Gotchas

- Keep MCP read-only with respect to user assets unless the user explicitly asks for `execute` mode or session-wallet setup or funding.
- Paired-wallet `execute` opens browser approval. Session-wallet `execute` signs and submits directly with the local session wallet key stored in the OS keychain, so use it only for a dedicated low-funded wallet the user intentionally set up.
- Pass `network` explicitly whenever the target network matters. Session-wallet execution requires it.
- `execute` mode, paired or session, rejects `config` and `providerUrl` and uses the trusted Sugar configuration and provider. Use `build` or `dry-run` to inspect a custom configuration.
- Pass partner attribution as top-level `partner` (forwarded through `sugar({ partner })`) on standard game tools and PvP Coinflip create or join, never as `metadata.partner` or `metadata.referrer`. Other tools reject `partner`.
- Each tool accepts only its documented inputs. An extra key, such as `partner` on a read or `config` on `sugar_login`, fails validation as an unrecognized key; remove it and retry.
- Route each flow to its own builders: PvP Coinflip never goes through `build_coinflip_transaction`, and SweetHouse deposits or redeems never go through game, referral, or NFT builders. Do not invent tools for unsupported games.
- Call the referral read before presenting a claimable amount.
- Keep `@beta` in install commands: the server is published under the npm `beta` tag, and `@latest` does not point to a release with the server yet.
- Do not tell users to edit the generated manifests, `.mcp.json`, or `mcp_config.json` by hand.

## Implementation checklist

- `network` is explicit wherever it matters.
- `execute` mode or session-wallet setup or funding was explicitly requested.
- Partner attribution, if any, is a top-level `partner`.
- `read_game_metadata` ran before any live game input or non-default `betCount`.
- Each call uses only that tool's documented inputs.
