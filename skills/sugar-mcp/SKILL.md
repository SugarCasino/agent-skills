---
name: sugar-mcp
description: Use when installing, configuring, operating, or troubleshooting the @sugarcasino/mcp server, its bundled MCP App, or its Codex, Claude Code, Cursor, or Antigravity plugin, including reading config, live game metadata, wallet balances, coin objects, NFT V1 catalog and ownership, or referral rewards; building standard, PvP, referral-claim, NFT V1 mint, or SweetHouse transaction plans (Keno and Soccer included); choosing read-only, build, dry-run, or execute mode; pairing browser wallets; managing local session wallets; opening, using, pausing or closing play sessions that bet from the paired wallet within approved limits; passing SuiNS owners; or explaining MCP safety boundaries. Use this whenever the user works with Sugar through an AI agent or MCP client rather than through app code.
license: MIT
metadata:
  author: sugar
  short-description: Operate the Sugar MCP server
  tags:
    - sugar
    - sui
    - mcp
    - transactions
---

# Sugar MCP

## Default workflow

1. Install the server with `add-mcp`, a manual stdio configuration, or the [plugin bundle](#plugin-bundle).
2. Confirm network, coins, NFT V1 package id, and game support with the [read tools](#read-tools).
3. Pick the builder for the flow from [Transaction and wallet tools](#transaction-and-wallet-tools).
4. Read [references/transaction-tools.md](references/transaction-tools.md) before calling any builder, for its modes, required fields, and input rules.
5. Read [references/wallets.md](references/wallets.md) before pairing a browser wallet, setting up or funding a session wallet, or using `execute` mode.
6. Read [references/play-sessions.md](references/play-sessions.md) before opening or using a play session, so the agent can bet from the paired wallet without an approval per bet.
7. Report tool errors with the missing field, unsupported config, network, owner, or coin detail needed to retry.

## Routing

- App code that imports `@sugarcasino/sdk`: `installation`, `create-standard-games`, `create-pvp-games`, [sweethouse](../sweethouse/SKILL.md), [sugar-nft](../sugar-nft/SKILL.md), or [referrals](../referrals/SKILL.md).

## Install

Use Node.js `^24.0.0 || ^26.0.0`.

Default: add Sugar MCP to detected coding agents:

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

Use the plugin bundle when the user wants marketplace installation or the bundled client integration.

- The Codex, Claude Code, and Cursor manifests register the version-pinned `@sugarcasino/mcp` stdio server through the bundled `.mcp.json`.
- The Antigravity manifest reads the same server from `mcp_config.json`.
- The plugin server can sign and submit with a local session wallet or play session key and opens local browser pages for wallet pairing.
- The repository marketplace resolves the plugin at `packages/mcp/plugin`.

Codex and Claude Code install from the public GitHub marketplace.

Codex:

```bash
codex plugin marketplace add SugarCasino/ts-sdks
codex plugin add sugar-mcp@sugar
```

For Codex, use a local path (`.` instead of `SugarCasino/ts-sdks`) only while developing unpublished changes in a checkout.

ChatGPT desktop or the Codex Plugins directory: install `sugar-mcp` from the `Sugar` source.

Claude Code, inside an interactive session:

```text
/plugin marketplace add SugarCasino/ts-sdks
/plugin install sugar-mcp@sugar
```

Claude Code, from a shell: `claude plugin marketplace add SugarCasino/ts-sdks`, then `claude plugin install sugar-mcp@sugar`.

Cursor: install through the Sugar repository marketplace at `https://github.com/SugarCasino/ts-sdks`, then reload Cursor.

## Read tools

Start with these when network, coin, NFT V1 package id, or game support is unclear:

| Tool | Returns |
| --- | --- |
| `read_config` | Network, provider URL, NFT V1 package id, configured coins, supported games |
| `read_game_metadata` | One game's live on-chain parameters, package id, default or requested coin type, transaction surface, support notes |
| `list_nfts` | NFT V1 catalog plus matching NFTs owned by one address or SuiNS name, with display-friendly identifiers and image URLs |
| `get_wallet_balances` | Aggregate balances for the connected wallet, a local session wallet, or an explicit owner |
| `list_wallet_coins` | Paginated coin objects for the same wallets (`limit` 1 to 100, default 50) |
| `get_connection_status` | Paired browser-wallet state, without secrets |
| `get_session_wallet` | The local session wallet's public address, balances, and funding links |
| `get_play_session` | The paired wallet's play sessions: status, stake limits, amounts staked, expiry and gas left |
| `get_execution_status` | Browser approval status for an execute-mode request, from its `requestId` only |
| `get_referral_commission` | Simulated commission claimable by one referrer for a selected or default coin type |
| `get_referral_level_up_usd_rewards` | Simulated USD level-up rewards claimable by one referrer |

`read_game_metadata`:

- Required: `game`.
- Optional: `coinType` (defaults to SUI) and `ignoreCache: true`, which refreshes SDK-cached parameters.
- Call it before showing stake limits, RTP, or game configs, and before supplying any live game input or a non-default `betCount`. Use `read_config` only for broad discovery.

`list_nfts`:

- Required: one owner address or SuiNS name.
- It is read-only.
- MCP follows all ownership pages and errors on a missing or repeated nonterminal cursor.
- App-capable hosts render the catalog and owned NFTs in separate views. Unsupported image URLs remain available as text.

Referral reads:

- Required: `owner`.
- They simulate the SDK claim transaction without submitting it.
- Commission reads and claims default to configured SUI. For USDC commissions, pass `config.sdk.coins.usdc.coinType` from `read_config` to both tools.
- Level-up USD rewards use configured USDC.
- A failed or unavailable simulation returns `referral.amount` as the base-unit string `"0"`.

## Transaction and wallet tools

| Flow | Tools |
| --- | --- |
| Standard games | `build_coinflip_transaction`, `build_keno_transaction`, `build_limbo_transaction`, `build_plinko_transaction`, `build_range_transaction`, `build_soccer_transaction`, `build_wheel_transaction` |
| PvP Coinflip | `build_pvp_coinflip_create_transaction`, `build_pvp_coinflip_join_transaction`, `build_pvp_coinflip_cancel_transaction` |
| Referrals | `build_referral_commission_claim_transaction`, `build_referral_level_up_usd_rewards_claim_transaction` |
| NFT V1 | `build_nft_v1_mint_transaction` |
| SweetHouse public pool (deposits, staked-coin redeem requests, delayed self-claims) | `build_sweethouse_deposit_transaction`, `build_sweethouse_redeem_request_transaction`, `build_sweethouse_claim_own_redeem_request_after_delay_transaction` |
| Paired browser wallet | `sugar_login`, `sugar_logout` |
| Local session wallet | `setup_session_wallet` (opens the one-time setup flow in the local browser), `fund_session_wallet` |
| Play session | `open_play_session`, `pause_play_session`, `resume_play_session`, `close_play_session`, `end_play_session` |
| Slots | None. Slots are backend-driven and have no MCP transaction builder. |

## Server behavior

- The MCP server uses `@sugarcasino/sdk` to read config, game metadata, balances, coin objects, NFTs, and referral rewards, and to build or dry-run unsigned transactions.
- Execution requires one of: browser approval from the paired wallet, a local session wallet the user created, or a play session the paired wallet approved.
- MCP sends operational telemetry: tool name, network, duration, and success or failure, with a random identifier per server process. It excludes tool arguments, results, errors, RPC URLs, wallet addresses, and approval links.
- Disable telemetry with any of these, then restart the server:
  - `--no-telemetry`
  - `SUGAR_MCP_TELEMETRY=0` in the server environment
  - `{ telemetry: false }` for an embedded server
- Embedded stdio startup: use `startSugarMcpServer()`.
- Programmatic integration: use `createSugarMcpServer()` and connect it through the MCP SDK 2 transport.

| Condition | Result |
| --- | --- |
| Unknown tool | Request rejects with invalid params (`-32602`). Refresh `tools/list` and use an advertised name. |
| Schema-validation failure | Tool error |
| Sugar handler failure | Tool error with text and structured error details |

## Gotchas

- Keep MCP read-only with respect to user assets unless the user explicitly asks for `execute` mode, session-wallet setup or funding, or a play session.
- Paired-wallet `execute` opens browser approval.
- Session-wallet `execute` signs and submits directly with the local session wallet key stored in the OS keychain, without a browser approval. Use it only for a dedicated low-funded wallet the user intentionally set up. Before signing, MCP checks the final transaction's sender, gas owner and action against the request, so tell the user what is verified when they rely on a session wallet.
- Play-session `execute` also signs and submits without a browser approval, within the stake limit and expiry the paired wallet approved. It works for standard games only. Confirm the stake with the user as for any bet.
- Pass `network` explicitly whenever the target network matters. Session-wallet and play-session execution require it.
- `execute` mode, with any wallet, rejects `config` and `providerUrl` and uses the trusted Sugar configuration and provider. Use `build` or `dry-run` to inspect a custom configuration. When the user asks to execute with their own provider or configuration, explain this and ask whether to execute on the trusted provider or stay in `build` or `dry-run`: they chose that endpoint, so replacing it is their decision.
- Pass partner attribution as top-level `partner` (forwarded through `sugar({ partner })`) on standard game tools, PvP Coinflip create or join, and `open_play_session`, never as `metadata.partner` or `metadata.referrer`. Other tools reject `partner`.
- Pass only a tool's documented inputs. An extra key, such as `partner` on a read or `config` on `sugar_login`, fails validation as an unrecognized key; remove it and retry.
- Route each flow to its own builders. PvP Coinflip never goes through `build_coinflip_transaction`. SweetHouse deposits or redeems never go through game, referral, or NFT builders.
- Do not invent tools for unsupported games.
- Call the referral read before presenting a claimable amount.
- Keep `@beta` in install commands, because the server is published under the npm `beta` tag and `@latest` does not point to a release with the server yet.
- Do not tell users to edit the generated manifests, `.mcp.json`, or `mcp_config.json` by hand.

## Implementation checklist

- `network` is explicit wherever it matters.
- `execute` mode, session-wallet setup or funding, or a play session was explicitly requested.
- The user chose the stake limit and duration of a play session.
- Partner attribution, if any, is a top-level `partner`.
- `read_game_metadata` ran before any live game input or non-default `betCount`.
- Each call uses only that tool's documented inputs.
- Every example of tool inputs names the tool it goes to, such as `build_coinflip_transaction`, because the inputs alone do not say which tool to call.
