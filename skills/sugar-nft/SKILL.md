---
name: sugar-nft
description: Use when reading or decoding the Sugar NFT V1 `NftV1Factory` catalog, listing an owner's `NftV1` objects via the SDK BCS type helper, resolving a catalog spec id, or building `client.sugar.tx.nftV1.mint` with @sugarcasino/sdk without hard-coded NFT package or factory ids. Use this whenever app code shows, lists, or mints Sugar NFTs, even if the user only says collectibles.
license: MIT
metadata:
  author: sugar
  short-description: Read and mint Sugar NFT V1 objects
  tags:
    - sugar
    - sui
    - sdk
    - nft
---

# Sugar NFT V1

## Default workflow

1. Extend the Sui client with `sugar()` for the intended network.
2. Read `nftV1` from `client.sugar.getConfig().packageIds` and `nftV1Factory` from `objectIds`.
3. Read [references/catalog-and-ownership.md](references/catalog-and-ownership.md) before reading the catalog or listing owned NFTs.
4. Fetch the factory with `content: true` and decode it with `client.sugar.bcs.NftV1Factory.parse(object.content)`.
5. List owned NFTs with `client.core.listOwnedObjects()`. Decode each object with `client.sugar.bcs.NftV1.parse(object.content)`. Pass:
   - `type: client.sugar.bcs.NftV1.typeTag({ package: nftV1 })`
   - `content: true`
   - pagination
6. Read [references/minting.md](references/minting.md) before building a mint.
7. Mint only through `client.sugar.tx.nftV1.mint` with a catalog-derived `specId`. Pass `maxPrice` when the user sets a mint-price cap.

## Routing

- SDK client not configured yet: `installation` first.
- Capy or bullshark SVG rendering: [suifrens-display](../suifrens-display/SKILL.md). Suifrens have their own appearance schema, separate from NFT V1 ownership and minting.

## Gotchas

- Derive the package and factory ids from the configured client in each environment. Do not copy them into application constants, because they differ per network.
- The SDK has no higher-level catalog method.
- Do not hand-write the mint Move target or price lookup.

## Implementation checklist

- Package and factory ids come from `client.sugar.getConfig()`.
- The factory and owned objects are fetched with `content: true` and decoded with the SDK BCS helpers.
- Ownership reads keep pagination.
- Mints use a catalog-derived `specId`, with `maxPrice` when the user set a cap.
