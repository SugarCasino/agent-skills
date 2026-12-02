# NFT V1 minting specification

Use this specification for SDK application code that builds a Sugar NFT V1 mint transaction after selecting a catalog specification.

## Builder

Build NFT V1 mints with the configured SDK transaction builder:

```ts
const tx = client.sugar.tx.nftV1.mint({
	owner,
	specId,
	maxPrice: maxAcceptedPriceMist,
});
```

Required:

- `owner`
- `specId`

Optional:

- `maxPrice`
- `gasBudget`
- `useGasCoin`

Derive `specId` from the decoded `NftV1Factory` catalog. The builder mints directly to the transaction sender, resolves the selected specification's SUI price from `objectIds.nftV1Factory`, and resolves the NFT package and SweetHouse object from SDK config.

Set `maxPrice` to the maximum mint price the user accepted, as a non-negative `bigint` in MIST. The cap excludes gas. When the transaction builds, the SDK reads the factory price and rejects with `RangeError` if it exceeds the cap, if `maxPrice` is not a non-negative `bigint`, or if `specId` is not in the factory catalog.

## Boundaries

- Do not hand-write the Move target.
- Do not hard-code mint price, NFT package id, factory id, or SweetHouse id.
- Use `useGasCoin` only when the app intentionally needs to override Mysten's default native SUI coin intent behavior.
- Submit or serialize the unsigned transaction through the application's normal wallet flow.
