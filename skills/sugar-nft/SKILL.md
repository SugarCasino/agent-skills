---
name: sugar-nft
description: Read or mint Sugar NFT V1 objects with @sugarcasino/sdk. Use when reading and decoding `NftV1Factory`, listing or decoding an owner's `NftV1` objects, deriving the network-specific type with the SDK BCS helper, building `client.sugar.tx.nftV1.mint`, resolving a catalog spec id, or avoiding hard-coded NFT package or factory ids.
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Read and mint Sugar NFT V1 objects
  tags:
    - sugar
    - sui
    - sdk
    - nft
---

# Sugar NFT V1

Use this skill for application code that imports `@sugarcasino/sdk` and reads the NFT V1 catalog, lists NFTs directly owned by an address, or builds an NFT V1 mint transaction. If the app has not configured the SDK client yet, use `installation` first.

For capy or bullshark SVG rendering, use [suifrens-display](../suifrens-display/SKILL.md). Suifrens have their own character appearance schema, separate from Sugar NFT V1 ownership and minting.

Get `packageIds.nftV1`, `objectIds.nftV1Factory`, and `bcs.NftV1.typeTag()` from the active client. This keeps package ids, factory ids, and Move types correct for the selected network.

## Default workflow

1. Extend the Sui client with `sugar()` for the intended network.
2. Read `nftV1` from `client.sugar.getConfig().packageIds` and `nftV1Factory` from `objectIds`.
3. Fetch the factory with `content: true` and decode it using `client.sugar.bcs.NftV1Factory`.
4. Derive the owned NFT type with `client.sugar.bcs.NftV1.typeTag({ package: nftV1 })`.
5. Call `client.core.listOwnedObjects()` with `type`, `content: true`, and pagination.
6. Decode each owned object with `client.sugar.bcs.NftV1`.
7. For catalog and ownership details, read [references/catalog-and-ownership.md](references/catalog-and-ownership.md).
8. For minting, read [references/minting.md](references/minting.md).

## References

- For catalog and ownership lookups, read [references/catalog-and-ownership.md](references/catalog-and-ownership.md).
- For mint transactions, read [references/minting.md](references/minting.md).

## Boundaries

- `packageIds.nftV1` is the package id used by ownership lookup and the mint builder.
- `objectIds.nftV1Factory` is the catalog object id. Use `client.sugar.bcs.NftV1Factory` to decode its `content`; the SDK does not provide a higher-level catalog client method.
- The SDK exposes NFT V1 minting only through `client.sugar.tx.nftV1.mint`; do not hand-write the Move target or price lookup.
- Derive package ids from the configured client in each environment. Do not copy them into application constants.

## Checklist

1. Confirm the client is extended with `sugar()` on the intended supported network.
2. Get `nftV1` from `packageIds` and `nftV1Factory` from `objectIds`.
3. Decode the factory with `NftV1Factory.parse(object.content)`.
4. Query owned objects with `NftV1.typeTag({ package: nftV1 })`, `content: true`, and `NftV1.parse(object.content)`.
5. Preserve pagination for ownership reads.
6. For minting, use a catalog-derived `specId` and pass `maxPrice` when the user sets a mint-price cap. Read [references/minting.md](references/minting.md).
