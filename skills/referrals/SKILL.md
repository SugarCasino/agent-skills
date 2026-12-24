---
name: referrals
description: Use when registering a Sugar partner wallet with sugar(), checking referral commission or level-up USD reward balances, building unsigned referral claim transactions with @sugarcasino/sdk, or fixing code that puts referral data in game metadata (use sugar-mcp for MCP referral tools). Use this whenever app code mentions partners, referrers, affiliate attribution, or referral payouts, even if the user does not name the SDK.
license: MIT
metadata:
  author: sugar
  short-description: Configure Sugar referrals
  tags:
    - sugar
    - sui
    - sdk
    - referrals
---

# Sugar referrals

## Default workflow

1. If the app needs attribution, register the partner as described in [Partner attribution](#partner-attribution).
2. Read the claimable amount with the matching `client.sugar.view.referral` method before showing a reward or asking the wallet to claim it.
3. Build the matching `client.sugar.tx.referral` transaction only when the user requests a claim.
4. Submit or serialize the unsigned transaction through the app's normal wallet flow.

## Routing

- Referral reads or unsigned claims through `@sugarcasino/mcp`: `sugar-mcp`.

## Partner attribution

Configure attribution once, when registering the client extension:

```ts
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sugar } from '@sugarcasino/sdk';

const client = new SuiGrpcClient({ baseUrl, network }).$extend(
	sugar({ partner: partnerWalletAddress }),
);
```

- The SDK normalizes `partner` when the extension is created.
- `undefined` leaves attribution unset.
- `partner` throws `TypeError` for:
  - an invalid address
  - an empty or blank string
  - a non-string runtime value

## Referral rewards

| Reward | View method | Builder | Coin |
| --- | --- | --- | --- |
| Commission | `client.sugar.view.referral.getCommission` | `client.sugar.tx.referral.claimCommission` | A selected supported coin; take `coinType` and display decimals from `client.sugar.getConfig().coins` |
| Level-up USD rewards | `client.sugar.view.referral.getLevelUpUsdRewards` | `client.sugar.tx.referral.claimLevelUpUsdRewards` | The configured USDC coin |

```ts
const { coinType } = client.sugar.getConfig().coins.sui;
const claimableCommission = await client.sugar.view.referral.getCommission({
	owner,
	coinType,
});

const commissionTx = client.sugar.tx.referral.claimCommission({
	owner,
	coinType,
});

const claimableLevelUpRewards = await client.sugar.view.referral.getLevelUpUsdRewards({ owner });
const levelUpRewardsTx = client.sugar.tx.referral.claimLevelUpUsdRewards({
	owner,
});
```

- Both views simulate the real claim transaction and return its amount in base units. Simulated amounts can change before execution.
- The builders produce unsigned transactions that transfer the claimed coin to `owner`.

View results:

| Condition | Result |
| --- | --- |
| Claim simulates successfully | Claimable amount |
| Claim aborts during simulation (nothing claimable, or a failed pool or oracle check) | `0n` |
| Invalid claim options | Rejects |
| Claim transaction cannot be built | Rejects |
| Provider or network failure | Rejects |

Handle rejections as errors, separately from a `0n` amount.

## Gotchas

- Make referral calls through the public SDK extension. Do not hand-write referral Move calls.
- Pass a wallet address as `partner`, never a campaign slug, label, or display name.
- Do not set `metadata.partner` or `metadata.referrer` on game transactions. The extension writes the configured address first in bet metadata, under the reserved `partner` key, across supported bet flows, and ignores those two metadata keys with a warning.
- Keep the same partner for the lifetime of a client. If attribution changes by campaign or session, select or create a client with the new partner before building transactions.
- A referrer or partner existing does not mean anything is claimable.
- Set `owner` to the wallet that will submit the claim and receive it.
- A transaction can execute and still fail on-chain without throwing. Check `result.$kind === 'FailedTransaction'` before showing success. The reason is in `result.FailedTransaction.status.error?.message`.

## Implementation checklist

- `sugar({ partner })` is registered once, with a wallet address.
- No referral values appear in transaction metadata.
- A claimable amount is read before it is shown or claimed.
- Claim errors are handled separately from a `0n` amount.
- The claim `owner` is the wallet that submits and receives it.
