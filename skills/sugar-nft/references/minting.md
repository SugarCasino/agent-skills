# NFT V1 minting

```ts
const tx = client.sugar.tx.nftV1.mint({
	owner,
	specId,
	maxPrice: maxAcceptedPriceMist,
});
```

## Inputs

Required:

- `owner`
- `specId`: take it from the decoded `NftV1Factory` catalog.

Optional:

- `maxPrice`: the maximum mint price the user accepted, as a non-negative `bigint` in MIST. The cap excludes gas.
- `gasBudget`
- `useGasCoin`: set it to `false` when a sponsor pays the gas, because the gas coin belongs to the sponsor. Otherwise omit it.

## Builder behavior

- Mints directly to the transaction sender.
- Resolves the selected specification's SUI price from `objectIds.nftV1Factory`.
- Resolves the NFT package and SweetHouse object from SDK config. Do not hard-code the mint price or the SweetHouse id.

When the transaction builds, the SDK reads the factory price and throws `RangeError` when:

- the factory price exceeds `maxPrice`.
- `maxPrice` is not a non-negative `bigint`.
- `specId` is not in the factory catalog.

Submit or serialize the unsigned transaction through the app's normal wallet flow.
