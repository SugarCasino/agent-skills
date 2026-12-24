# SweetHouse public pool

## Deposit

Deposits a supported coin into the public pool and sends staked coins back to `owner`.

Required:

- `owner`
- `coinType`
- `amount`

Optional:

- `gasBudget`
- `useGasCoin`: set it to `false` when a sponsor pays the gas of a native SUI deposit, because the gas coin belongs to the sponsor. Otherwise omit it.

```ts
const tx = client.sugar.tx.sweetHouse.deposit({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	amount: 1_000_000_000n,
});
```

## Redeem request

Spends staked coins of the selected pool to create a redeem request.

Required:

- `owner`
- `coinType`
- `amount`

Optional:

- `gasBudget`

```ts
const tx = client.sugar.tx.sweetHouse.redeemRequest({
	owner,
	coinType: client.sugar.getConfig().coins.sui.coinType,
	amount: 1_000_000_000n,
});
```

- The builder sources `StakedCoin<coinType>`, not the underlying coin.
- Do not pass `useGasCoin` or explicit coin object ids; the builder does not accept them.

## Claim own redeem request after delay

Claims your own redeem request once the on-chain delay has passed.

Required:

- `owner`: the address that created the redeem request. The signer must be that address.
- `coinType`: the pool's original coin type.
- `requestId`: the redeem request object id, usually obtained from transaction effects or `RedeemRequestCreatedEvent`.

Optional:

- `gasBudget`

```ts
const tx = client.sugar.tx.sweetHouse.claimOwnRedeemRequestAfterDelay({
	owner,
	coinType,
	requestId,
});
```

## Events

Decode redeem events with the generated BCS helper, because `parseSugarEvent` covers supported game events only.

```ts
const event = client.sugar.bcs.RedeemRequestCreatedEvent.parse(suiEvent.bcs);
```
