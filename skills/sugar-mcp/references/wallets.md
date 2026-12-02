# MCP wallets specification

Use this specification for `@sugarcasino/mcp` wallet reads, paired browser-wallet approval, and local session-wallet behavior.

## Paired browser wallet

Pair a browser wallet with these tools:

- `sugar_login`
- `sugar_logout`
- `get_connection_status`
- `get_execution_status`

`sugar_login` opens a secure browser wallet pairing flow. Without `network`, it pairs the saved default network, else testnet. `sugar_logout` forgets the paired wallet for the selected network. `get_connection_status` reads connection state without exposing secrets. `get_execution_status` checks browser approval status for an execute-mode transaction request.

In `mode: "execute"` with the connected wallet, the requested `owner` must resolve to the authorized paired address for that network. MCP opens the approval page in the local browser and returns a request ID. It returns the approval URL only when the browser could not be opened; then give that URL to the user. The paired wallet signs in the browser. Use `get_execution_status` with the returned request ID to check the result. MCP reports `approved` after the originating network confirms the expected digest, the authorized paired sender, and successful execution.

A request can expire before the wallet reports submission. An `unconfirmed` result includes the digest reported by the wallet. Poll the same request ID before considering another submission. Finished and unconfirmed statuses stay available for one hour after their last update, then MCP drops them. Receipt lookup stays on the originating network even if the server default changes or the status call supplies a different network. A matching approval callback can be retried without creating a new approval.

The hosted Sugar approval site supports game transactions. For connected-wallet execution of SweetHouse, NFT mint, or referral claims, configure a compatible approval site locally or build unsigned bytes for a wallet to sign.

Set `SUGAR_MCP_BRIDGE_WEB_URL` to the approval site's HTTP(S) origin, for example `http://localhost:5173`. The standalone CLI also accepts `--web-url`. The login and logout tools read this local configuration. Besides `network`, they accept `timeoutMs` (at most 30 minutes) and `maxBodyBytes` (at most 1048576), matching the CLI bridge options. The bridge page always opens in the browser, so `open: false` is rejected; to get the URL instead, have the user run `sugar login --no-open` in a terminal.

The bridge derives the origin from the configured URL for pairing, approval, and logout. Paths and trailing slashes resolve to the same origin. URLs with embedded credentials or schemes other than HTTP(S) are rejected. If a custom site returns 403, verify that its scheme, host, and port match the configured origin. For an expired browser request, restart the corresponding flow.

One MCP process keeps at most 8 approval, login, logout, and session wallet setup pages open at once. An extra request fails; finish or close an open page, or wait for it to expire, then retry.

The CLI manages the paired wallet outside an MCP client: `npx -y @sugarcasino/mcp@beta login --network testnet` (or `mainnet`), `status`, `logout` (`--all` for every network), and `clean`. CLI login and logout accept `--no-open`, `--timeout-ms`, and `--max-body-bytes`. `clean` removes only the paired-wallet credentials; session wallets keep their metadata and their signing keys in the OS keychain.

## Local session wallet

Use these tools for persistent local session wallets:

- `setup_session_wallet`
- `get_session_wallet`
- `fund_session_wallet`

`setup_session_wallet` opens a one-time setup page in the default local browser and returns `setup-pending`. Continue in that browser to create or recover a wallet or import a `suiprivkey...` export. The setup link and wallet secrets stay in the browser flow. The page shows input errors, such as a missing confirmation or a name over 80 characters, and lets the user correct them there. `SUGAR_MCP_SESSION_SETUP_TIMEOUT_MS` sets how long setup pages stay available (default 600000).

Named session wallets survive restarts and are shared between networks. Use the returned wallet's UUID as `sessionWalletId` on supported wallet reads and game/SweetHouse tools to select it; omitting the ID selects the first saved wallet. Do not infer that the most recently created wallet becomes the default.

If setup was interrupted after the keychain write, check `get_session_wallet` before starting setup again. MCP completes the pending save on the next wallet read. For unreadable or unrecognized wallet metadata, restore the metadata file before retrying. Malformed profile entries are skipped when listing wallets.

`get_session_wallet` reads the local session wallet's public address, balances, funding QR code, and funding links. If the response is `setup-required`, use `setup_session_wallet` to start setup at the user's request.

`fund_session_wallet` requires a paired browser wallet and opens a prefilled funding form for the selected session wallet. The user chooses the coin and amount and signs the transfer in the browser.

In `mode: "execute"` with `executionWallet: "session"`, MCP signs and submits directly with the local session wallet key stored in the OS keychain. Use this only for a dedicated low-funded wallet the user intentionally set up.

On game and SweetHouse tools, `mode: "execute"` with `executionWallet: "session"` can omit `owner`. A supplied owner must match the selected session wallet. Build and dry-run require an explicit owner. NFT mint and referral claims do not accept session execution inputs; use browser approval for those flows.

Game and SweetHouse session execution require an explicit `network`, so the session wallet never signs on a network the request did not name. They use the default SDK configuration and network provider: omit `config` and `providerUrl`. Standard games and PvP Coinflip create and join still accept top-level `partner`. Before signing the final bytes, MCP verifies the sender and gas owner, the expected action on the trusted package and SweetHouse object, the coin type, the target game for PvP join and cancel, and any required transfer of the result to the signer. If verification fails, report the error.

Apart from the PvP join `maxStake`, session execution has no per-transaction spending cap: the session-wallet balance is the only limit. Fund it for both the wager and gas.

Wallet validation uses `TypeError` for malformed recovery phrases and `RangeError` for unsupported private-key schemes or oversized bridge requests. Local setup pages display the error message. Expiration, missing wallet state, and unavailable keychain storage remain operational errors.

## Wallet reads

Use these read tools for balances and coin objects:

- `get_wallet_balances`: aggregate balances for the connected wallet, a local session wallet, or an explicit owner
- `list_wallet_coins`: paginated individual coin objects for the connected wallet, a local session wallet, or an explicit owner

A missing, empty, or repeated cursor on a nonterminal balance page raises an error for the whole read. Retry the balance request before reporting totals. A balance read stops after 30 seconds and looks up on-chain metadata for at most 50 unknown coin types; the others show their type name. When the token precision is unavailable, report the raw balance in base units. Omitting `coinType` from `list_wallet_coins` requests configured SUI.

`owner` accepts a Sui address, SuiNS name, or SuiNS subname. Report tool errors with the missing owner, network, or coin detail needed to retry.
