# MCP wallets

## Paired browser wallet

### Login and logout

- `sugar_login` opens a secure browser wallet pairing flow. Without `network`, it pairs the saved default network, else testnet.
- `sugar_logout` forgets the paired wallet for the selected network.

### Execute with the connected wallet

In `mode: "execute"` with the connected wallet:

1. The requested `owner` must resolve to the authorized paired address for that network.
2. MCP opens the approval page in the local browser and returns a request ID. It returns the approval URL only when it could not open the browser; then give that URL to the user.
3. The paired wallet signs in the browser.
4. Pass the request ID to `get_execution_status` to check the result. MCP reports `approved` after the originating network confirms the expected digest, the authorized paired sender, and successful execution.

Status rules:

- A request can expire before the wallet reports submission. An `unconfirmed` result includes the digest the wallet reported; poll the same request ID before considering another submission.
- Finished and unconfirmed statuses stay available for one hour after their last update.
- `get_execution_status` accepts only `requestId`. Receipt lookup stays on the originating network even if the server default changes.
- A matching approval callback can be retried without creating a new approval.

### Approval site

- The hosted Sugar approval site supports game transactions.
- For connected-wallet execution of SweetHouse, NFT mint, referral claims, or opening, pausing, resuming or closing a play session, configure a compatible approval site locally or build unsigned bytes for a wallet to sign.
- Set `SUGAR_MCP_BRIDGE_WEB_URL` to the approval site's HTTP(S) origin, for example `http://localhost:5173`. The standalone CLI also accepts `--web-url`. The login and logout tools read this local configuration.
- The bridge derives one origin from the configured URL for pairing, approval, and logout, so paths and trailing slashes do not change it.
- URLs with embedded credentials or schemes other than HTTP(S) are rejected.
- If a custom site returns 403, check that its scheme, host, and port match the configured origin.
- For an expired browser request, restart the corresponding flow.

Login and logout tool inputs, matching the CLI bridge options:

- `network`
- `timeoutMs`: at most 30 minutes.
- `maxBodyBytes`: at most 1048576.
- `open: false` is rejected because the bridge page always opens in the browser. To get the URL instead, have the user run `sugar login --no-open` in a terminal.

Limits:

- One MCP process keeps at most 8 approval, login, logout, and session wallet setup pages open at once. An extra request fails; finish or close an open page, or wait for it to expire, then retry.

### CLI

The CLI manages the paired wallet outside an MCP client:

```bash
npx -y @sugarcasino/mcp@beta login --network testnet   # or mainnet
npx -y @sugarcasino/mcp@beta status
npx -y @sugarcasino/mcp@beta logout                    # --all for every network
npx -y @sugarcasino/mcp@beta clean
```

- CLI `login` and `logout` accept `--no-open`, `--timeout-ms` (`SUGAR_MCP_BRIDGE_TIMEOUT_MS`, default 300000) and `--max-body-bytes` (`SUGAR_MCP_BRIDGE_MAX_BODY_BYTES`, default 16384, at most 1048576).
- `clean` removes only the paired-wallet credentials. Session wallets keep their metadata and their signing keys in the OS keychain.

## Local session wallet

A session wallet holds its own funds. To bet from the paired wallet instead, within limits it approves, use a [play session](play-sessions.md).

### Setup

- `setup_session_wallet` opens a one-time setup page in the default local browser and returns `setup-pending`.
- The user continues in that browser to create or recover a wallet or import a `suiprivkey...` export. The setup link and wallet secrets stay in the browser flow.
- The page shows input errors, such as a missing confirmation or a name over 80 characters, and lets the user correct them there.
- `SUGAR_MCP_SESSION_SETUP_TIMEOUT_MS` sets how long setup pages stay available (default 600000).
- If setup was interrupted after the keychain write, check `get_session_wallet` before starting setup again. MCP completes the pending save on the next wallet read.
- For unreadable or unrecognized wallet metadata, restore the metadata file before retrying.
- Malformed profile entries are skipped when listing wallets.

### Selection, reads, and funding

- Named session wallets survive restarts and are shared between networks.
- Pass the returned wallet's UUID as `sessionWalletId` on supported wallet reads and game or SweetHouse tools. Omitting it selects the first saved wallet, not the most recently created one.
- `get_session_wallet` also returns a funding QR code. If it responds `setup-required`, call `setup_session_wallet` when the user asks to start setup.
- `fund_session_wallet` requires a paired browser wallet and opens a prefilled funding form for the selected session wallet. The user chooses the coin and amount and signs the transfer in the browser.

### Session execution

- On game and SweetHouse tools, `mode: "execute"` with `executionWallet: "session"` can omit `owner`. A supplied `owner` must match the selected session wallet.
- `build` and `dry-run` require an explicit `owner`.
- NFT mint and referral claims do not accept session execution inputs.
- The required explicit `network` keeps the session wallet from signing on a network the request did not name.
- Standard games and PvP Coinflip create and join still accept top-level `partner`.
- Apart from the PvP join `maxStake`, session execution has no per-transaction spending cap: the session-wallet balance is the only limit. Fund it for both the wager and gas.

Before signing the final bytes, MCP verifies:

- the sender and gas owner
- the expected action on the trusted package and SweetHouse object
- the coin type
- the target game for PvP join and cancel
- any required transfer of the result to the signer

If verification fails, report the error.

### Errors

| Condition                                                      | Error             |
| -------------------------------------------------------------- | ----------------- |
| Malformed recovery phrase                                      | `TypeError`       |
| Unsupported private-key scheme or oversized bridge request     | `RangeError`      |
| Expiration, missing wallet state, unavailable keychain storage | operational error |

Local setup pages display the validation message.

## Wallet reads

- A missing, empty, or repeated cursor on a nonterminal balance page fails the whole read. Retry the balance request before reporting totals.
- A balance read stops after 30 seconds.
- A balance read looks up on-chain metadata for at most 50 unknown coin types; the rest show their type name.
- When token precision is unavailable, report the raw balance in base units.
- Omitting `coinType` from `list_wallet_coins` requests configured SUI.
