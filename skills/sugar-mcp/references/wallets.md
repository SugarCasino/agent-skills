# MCP wallets specification

Use this specification for `@sugarcasino/mcp` wallet reads, paired browser-wallet approval, and local session-wallet behavior.

## Paired browser wallet

Pair a browser wallet with these tools:

- `sugar_login`
- `sugar_logout`
- `get_connection_status`
- `get_execution_status`

`sugar_login` opens a secure browser wallet pairing flow. `sugar_logout` forgets the paired wallet for the selected network. `get_connection_status` reads connection state without exposing secrets. `get_execution_status` checks browser approval status for an execute-mode transaction request.

In `mode: "execute"` with the connected wallet, the requested `owner` must resolve to the authorized paired address for that network. The paired wallet signs in the browser. Use `get_execution_status` with the returned request ID to check the result. MCP reports `approved` after the originating network confirms the expected digest, the authorized paired sender, and successful execution.

The receipt checks and `unconfirmed` status described here are available in MCP `1.0.0-beta.3`. With `0.0.1-beta.2`, verify the digest on the originating network before reporting success or retrying.

A request can expire before the wallet reports submission. An `unconfirmed` result includes the digest reported by the wallet. Poll the same request ID before considering another submission. Receipt lookup stays on the originating network even if the server default changes or the status call supplies a different network. A matching approval callback can be retried without creating a new approval.

The hosted Sugar approval site supports game transactions. For connected-wallet execution of SweetHouse, NFT mint, or referral claims, configure a compatible approval site locally or build unsigned bytes for a wallet to sign.

Set `SUGAR_MCP_BRIDGE_WEB_URL` to the approval site's HTTP(S) origin, for example `http://localhost:5173`. The standalone CLI also accepts `--web-url`. The login and logout tools read this local configuration and accept `timeoutMs`, `maxBodyBytes`, `open`, and `noOpen`.

In MCP `1.0.0-beta.3`, the bridge uses the URL's origin for pairing, approval, and logout. Paths and trailing slashes resolve to the same origin. URLs with embedded credentials or schemes other than HTTP(S) are rejected. In MCP `0.0.1-beta.2`, the bridge compares the configured string directly with the browser's `Origin` header. If a custom site returns 403, use the exact origin without a path or trailing slash. For an expired browser request, restart the corresponding flow.

## Local session wallet

Use these tools for persistent local session wallets:

- `setup_session_wallet`
- `get_session_wallet`
- `fund_session_wallet`

`setup_session_wallet` opens a one-time setup page in the default local browser and returns `setup-pending`. Continue in that browser to create or recover a wallet or import a `suiprivkey...` export. The setup link and wallet secrets stay in the browser flow.

Named session wallets survive restarts and are shared between networks. Use the returned wallet's UUID as `sessionWalletId` on supported wallet reads and game/SweetHouse tools to select it; omitting the ID selects the first saved wallet. Do not infer that the most recently created wallet becomes the default.

If setup was interrupted after the keychain write, check `get_session_wallet` before starting setup again. MCP completes the pending save on the next wallet read. For unreadable or unrecognized wallet metadata, restore the metadata file before retrying. Malformed profile entries are skipped when listing wallets.

`get_session_wallet` reads the local session wallet's public address, balances, funding QR code, and funding links. If the response is `setup-required`, use `setup_session_wallet` to start setup at the user's request.

`fund_session_wallet` requires a paired browser wallet and opens a prefilled funding form for the selected session wallet. The user chooses the coin and amount and signs the transfer in the browser.

In `mode: "execute"` with `executionWallet: "session"`, MCP signs and submits directly with the local session wallet key stored in the OS keychain. Use this only for a dedicated low-funded wallet the user intentionally set up.

On game and SweetHouse tools, `mode: "execute"` with `executionWallet: "session"` can omit `owner`. A supplied owner must match the selected session wallet. Build and dry-run require an explicit owner. NFT mint and referral claims do not accept session execution inputs; use browser approval for those flows.

Game and SweetHouse session execution require the default SDK configuration and network provider. Omit `config` and `providerUrl`. The top-level `partner` field remains available for partner attribution. Before signing the final bytes, MCP verifies the sender and gas owner, the expected action on the trusted package and SweetHouse object, and any required transfer of the result to the signer. If verification fails, report the error.

Wallet validation uses `TypeError` for malformed recovery phrases and `RangeError` for unsupported private-key schemes or oversized bridge requests. Local setup pages display the error message. Expiration, missing wallet state, and unavailable keychain storage remain operational errors.

## Wallet reads

Use these read tools for balances and coin objects:

- `get_wallet_balances`: aggregate balances for the connected wallet, a local session wallet, or an explicit owner
- `list_wallet_coins`: paginated individual coin objects for the connected wallet, a local session wallet, or an explicit owner

A missing, empty, or repeated cursor on a nonterminal balance page raises an error for the whole read. Retry the balance request before reporting totals. When the token precision is unavailable, report the raw balance in base units. In MCP `1.0.0-beta.3`, omitting `coinType` from `list_wallet_coins` requests configured SUI. Pass a coin type explicitly if you need the same filter across versions.

`owner` accepts a Sui address, SuiNS name, or SuiNS subname. Report tool errors with the missing owner, network, or coin detail needed to retry.
