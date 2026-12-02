---
name: sugar-nft
description: Use when reading or decoding the Sugar NFT V1 `NftV1Factory` catalog, listing an owner's `NftV1` objects via the SDK BCS type helper, resolving a catalog spec id, or building `client.sugar.tx.nftV1.mint` with @sugarcasino/sdk without hard-coded NFT package or factory ids.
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

Use this skill for application code that imports `@sugarcasino/sdk` to read the NFT V1 catalog, list NFTs an address owns directly, or build an NFT V1 mint. If the SDK client is not configured yet, use `installation` first. For capy or bullshark SVG rendering, use [suifrens-display](../suifrens-display/SKILL.md): Suifrens have their own appearance schema, separate from NFT V1 ownership and minting.

## Workflow

1. Extend the Sui client with `sugar()` for the intended network.
2. Read `nftV1` from `client.sugar.getConfig().packageIds` and `nftV1Factory` from `objectIds`. Derive them from the configured client in each environment; do not copy package or factory ids into application constants.
3. Fetch the factory with `content: true` and decode it with `client.sugar.bcs.NftV1Factory.parse(object.content)`. The SDK has no higher-level catalog method. See [references/catalog-and-ownership.md](references/catalog-and-ownership.md).
4. List owned NFTs with `client.core.listOwnedObjects()`, passing `type: client.sugar.bcs.NftV1.typeTag({ package: nftV1 })`, `content: true`, and pagination. Decode each object with `client.sugar.bcs.NftV1.parse(object.content)`.
5. Mint only through `client.sugar.tx.nftV1.mint` with a catalog-derived `specId`, and pass `maxPrice` when the user sets a mint-price cap. Do not hand-write the Move target or price lookup. See [references/minting.md](references/minting.md).
