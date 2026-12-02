# NFT V1 minting

```ts
const tx = client.sugar.tx.nftV1.mint({
	owner,
	specId,
	maxPrice: maxAcceptedPriceMist,
});
```

`owner` and `specId` are required. `maxPrice`, `gasBudget`, and `useGasCoin` are optional.

Take `specId` from the decoded `NftV1Factory` catalog. The builder mints directly to the transaction sender, resolves the selected specification's SUI price from `objectIds.nftV1Factory`, and resolves the NFT package and SweetHouse object from SDK config.

Set `maxPrice` to the maximum mint price the user accepted, as a non-negative `bigint` in MIST. The cap excludes gas. When the transaction builds, the SDK reads the factory price and rejects with `RangeError` if it exceeds the cap, if `maxPrice` is not a non-negative `bigint`, or if `specId` is not in the factory catalog.

Do not hard-code the mint price or the SweetHouse id. Pass `useGasCoin` only when the app deliberately overrides Mysten's default native SUI coin intent behavior. Submit or serialize the unsigned transaction through the app's normal wallet flow.
