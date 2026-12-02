---
name: referrals
description: Use when registering a Sugar partner wallet with sugar(), checking referral commission or level-up USD reward balances, building unsigned referral claim transactions with @sugarcasino/sdk, or fixing code that puts referral data in game metadata (use sugar-mcp for MCP referral tools).
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Configure Sugar referrals
  tags:
    - sugar
    - sui
    - sdk
    - referrals
---

# Sugar Referrals

Use this skill for application code that imports `@sugarcasino/sdk`. For referral reads or unsigned claims through `@sugarcasino/mcp`, use `sugar-mcp` instead. Make referral calls through the public SDK extension; do not hand-write referral Move calls.

## Partner attribution

Configure attribution once, when registering the client extension:

```ts
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { sugar } from '@sugarcasino/sdk';

const client = new SuiGrpcClient({ baseUrl, network }).$extend(
	sugar({ partner: partnerWalletAddress }),
);
```

`partner` must be a wallet address, never a campaign slug, label, or display name. The SDK normalizes it when the extension is created and throws `TypeError` for an invalid address, an empty or blank string, or a non-string runtime value. `undefined` leaves attribution unset.

Do not set `metadata.partner` or `metadata.referrer` on game transactions. The extension writes the configured address first in bet metadata, under the reserved `partner` key, across supported bet flows, and ignores those two metadata keys with a warning.

Keep the same partner for the lifetime of a client. If attribution changes by campaign or session, select or create a client with the new partner before building transactions.

## Referral rewards

Read the claimable amount with the matching `client.sugar.view.referral` method before showing a reward or asking the wallet to claim it, and build the matching `client.sugar.tx.referral` transaction only when the user requests a claim. A referrer or partner existing does not mean anything is claimable. Commission claims use a selected supported coin; take its `coinType` and display decimals from `client.sugar.getConfig().coins`. Level-up USD reward claims use the configured USDC coin.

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

Both views simulate the real claim transaction and return its amount in base units. A claim that aborts during simulation returns `0n`, so `0n` can mean nothing is claimable or that a pool or oracle check failed. Invalid claim options, a claim transaction that cannot be built, and provider or network failures reject instead of returning `0n`; handle them as errors. Simulated amounts can change before execution.

The builders produce unsigned transactions that transfer the claimed coin to `owner`, so set `owner` to the wallet that will submit the claim and receive it. Submit or serialize them through the app's normal wallet flow.
