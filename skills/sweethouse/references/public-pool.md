# SweetHouse public pool

## Deposit

Deposits a supported coin into the public pool and sends staked coins back to `owner`.

```ts
const tx = client.sugar.tx.sweetHouse.deposit({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	amount: 1_000_000_000n,
});
```

Requires `owner`, `coinType`, and `amount`; accepts `gasBudget` and `useGasCoin`. Omit `useGasCoin` to keep Mysten's default native SUI coin intent behavior, and set it only when the app needs to override that.

## Redeem request

Spends staked coins of the selected pool to create a redeem request.

```ts
const tx = client.sugar.tx.sweetHouse.redeemRequest({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	amount: 1_000_000_000n,
});
```

Requires `owner`, `coinType`, and `amount`; accepts `gasBudget`. The builder sources `StakedCoin<coinType>`, not the underlying coin, and does not accept `useGasCoin` or explicit coin object ids.

## Claim own redeem request after delay

Once the on-chain delay has passed, claim your own redeem request with the pool's original `coinType`.

```ts
const tx = client.sugar.tx.sweetHouse.claimOwnRedeemRequestAfterDelay({
	owner,
	coinType,
	requestId,
});
```

Requires `owner`, `coinType`, and `requestId`; accepts `gasBudget`. The signer must be the address that created the redeem request. `requestId` is the redeem request object id, usually obtained from transaction effects or `RedeemRequestCreatedEvent`.

## Events

Decode redeem events with the generated BCS helper. `parseSugarEvent` covers supported game events only.

```ts
const event = client.sugar.bcs.RedeemRequestCreatedEvent.parse(suiEvent.bcs);
```
