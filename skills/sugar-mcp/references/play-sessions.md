# MCP play sessions

A play session lets the server place standard game bets (Coinflip, Keno, Limbo, Plinko, Range, Soccer and Wheel) for the paired wallet without an approval per bet. The paired wallet approves one opening: a stake limit per coin, an expiry and some SUI for gas. After that, a local play session key signs each bet without browser approval. Stakes come from the paired wallet's address balance through native Sui allowances, and payouts return to it.

The key lives in `~/.sugar-mcp/play-session-keys.json`, readable only by the user. It holds only gas, so there is nothing to back up: a lost key is replaced by closing its session and opening a new one.

Every tool here needs a paired wallet (`sugar_login`) on the target network.

## Tools

| Tool | Signer | Effect |
| --- | --- | --- |
| `open_play_session` | Paired wallet | Opens the session |
| `get_play_session` | None | Reads this device's session, and the wallet's others in `otherSessions` |
| `pause_play_session` | Paired wallet | Stops the key until a resume |
| `resume_play_session` | Paired wallet | Gives the same key its paused allowances back, with the same limits and expiry |
| `close_play_session` | Paired wallet | Deletes the session for good. `openingDigest` closes one of `otherSessions` |
| `end_play_session` | Play session key | Pauses without browser approval and returns the key's remaining SUI to the paired wallet |

- The paired-wallet tools take `mode`: `build` (default), `dry-run` or `execute`. There is no `read-only` mode.
- `end_play_session` accepts only `network` and submits immediately.

## Availability

- Play sessions have default ids on testnet only. `open_play_session` rejects `config`, so no session can be opened on mainnet for now.
- `execute` of the paired-wallet tools opens the hosted approval site, where the paired wallet reviews and signs. Follow the request with `get_execution_status`.

## Open

| Input | Default | Rules |
| --- | --- | --- |
| `coins` | Required | `{ coinType, stakeLimit }` per coin. Each coin appears once, because the session holds one allowance per coin. `stakeLimit` is a currency amount above 0 and covers the session's whole life. `coinType` defaults to SUI. |
| `durationHours` | 720 (30 days) | At most 2160 (90 days). |
| `gasFloat` | `0.1` | SUI for the key's gas, at most 1. |
| `partner` | None | Recorded for every bet of the session. Bets cannot add it later. |
| `gasBudget` | `50000000` (0.05 SUI) | Gas budget in MIST for the opening. |

- Ask the user for the stake limit and duration, and repeat them from `summary.playSession` before approval: after it, bets need no approval.
- `config` and `providerUrl` are rejected in every mode.
- Sign a built opening within an hour, or build a new one. The server may drop its key after that.
- The wallet has one open or paused session per network on this device. While it exists, opening another fails: resume or close it.
- This device keeps at most 8 play session keys per wallet and network. When full, an opening fails until an old key's session is closed and its gas returned, or an hour has passed.
- The opening moves the wallet's coin objects of each session coin into its address balance, and deletes the wallet's expired sessions, from any device, and this device's used-up session. Live sessions of other devices stay.

## Bet

Standard game tools accept `executionWallet: "play-session"`:

```json
{
	"network": "testnet",
	"mode": "execute",
	"executionWallet": "play-session",
	"stake": "1",
	"side": "heads"
}
```

- `execute` signs and submits at once and requires `network`. `build` and `dry-run` also build the bet for the session key.
- `owner` is optional. If supplied, it must be the paired wallet.
- `gasBudget`, `partner` and `useGasCoin` are refused. A low gas budget would let losses land while wins run out of gas, the session already records the partner chosen at opening, and the stake comes from the paired wallet.
- Each `metadata` value fits in 64 encoded bytes, and the on-chain registry must allow its key.
- The stake limit counts what is drawn from the wallet. The part of a stake paid by free bets (`cashStake` below `stake`) is outside it.

## Status

| `playSession.status` | Next step |
| --- | --- |
| `active` | At least one coin can still be staked. Check each entry of `allowances` for the coin. |
| `paused` | `resume_play_session` |
| `limit-reached` or `expired` | `open_play_session`, which replaces it. `expired` starts one minute before the expiry. |
| `closed` | No session with a key on this device. `open_play_session` |

## Stop

1. To stop for now, call `pause_play_session`, or `end_play_session` when no browser approval is possible. `end_play_session` also returns the gas, so after a resume the wallet must send SUI to `sessionAddress` before the key can bet.
2. To stop for good, call `close_play_session`, have the wallet sign it, then call `end_play_session` to return the gas left on the key.

- If the key is lost, or may be compromised, use `close_play_session`, not `end_play_session`. For a lost key, pass the `openingDigest` from `otherSessions`.
- `resume_play_session` is refused once the session expired or used its limits, or when another key may sign for the session address. Close it and open a new one.

Result of `end_play_session`:

- `playSession.status` is `paused` once the session is stopped, or `failed` when that transaction failed. A session that had already expired or used its limits keeps its status.
- `playSession.refunds` lists the gas returned from the keys of closed sessions. Check each entry: one can be `failed`, with an `error`, while the pause succeeded. Call `end_play_session` again to retry it.
- A paused session without gas to return submits nothing.
