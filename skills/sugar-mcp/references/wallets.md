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

- The hosted Sugar approval site supports game transactions and opening, pausing, resuming or closing a play session.
- For connected-wallet execution of SweetHouse, NFT mint or referral claims, configure a compatible approval site locally or build unsigned bytes for a wallet to sign.
- Set `SUGAR_MCP_BRIDGE_WEB_URL` to the approval site's HTTP(S) origin, for example `http://localhost:5173`. The standalone CLI also accepts `--web-url`. The login and logout tools read this local configuration.
- The bridge derives one origin from the configured URL for pairing, approval, and logout, so paths and trailing slashes do not change it.
- URLs with embedded credentials or schemes other than HTTP(S) are rejected.
- If a custom site returns 403, check that its scheme, host, and port match the configured origin.
- For an expired browser request, restart the corresponding flow.

Login and logout tool inputs, matching the CLI bridge options:

- `network`
- `timeoutMs`: at most 30 minutes.
- `maxBodyBytes`: at most 1048576.
- `open: false` is rejected because the bridge page always opens in the browser. To get the URL instead, have the user run `npx -y @sugarcasino/mcp@beta login --no-open` in a terminal.
- An invalid value, in the input or in a `SUGAR_MCP_BRIDGE_*` variable, is a tool error and no page opens. Correct it and retry.

Limits:

- One MCP process keeps at most 8 approval, login, and logout pages open at once. An extra request fails; finish or close an open page, or wait for it to expire, then retry.

### CLI

The CLI manages the paired wallet outside an MCP client:

```bash
npx -y @sugarcasino/mcp@beta login --network testnet   # or mainnet
npx -y @sugarcasino/mcp@beta status
npx -y @sugarcasino/mcp@beta logout                    # --all for every network
npx -y @sugarcasino/mcp@beta clean
```

- CLI `login` and `logout` accept `--no-open`, `--timeout-ms` (`SUGAR_MCP_BRIDGE_TIMEOUT_MS`, default 300000) and `--max-body-bytes` (`SUGAR_MCP_BRIDGE_MAX_BODY_BYTES`, default 16384, at most 1048576).
- `clean` removes only the paired-wallet credentials. Play session keys stay.

## Play session key

To bet without an approval per bet, open a [play session](play-sessions.md). Its key signs standard game bets that stake from the paired wallet, within the limits that wallet approved.

## Errors

- If `~/.sugar-mcp/credentials.json` or `~/.sugar-mcp/play-session-keys.json` cannot be read, ask the user to restore the file before retrying.
- The bridge rejects a callback body over `maxBodyBytes`, and the request stays pending until it expires.
- Operational failures, such as an expired request, are generic errors.

## Wallet reads

- A missing, empty, or repeated cursor on a nonterminal balance page fails the whole read. Retry the balance request before reporting totals.
- A balance read stops after 30 seconds.
- A balance read looks up on-chain metadata for at most 50 unknown coin types; the rest show their type name.
- When token precision is unavailable, report the raw balance in base units.
- Omitting `coinType` from `list_wallet_coins` requests configured SUI.
