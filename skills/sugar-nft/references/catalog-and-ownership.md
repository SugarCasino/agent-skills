# NFT V1 catalog and ownership

## Catalog lookup

The catalog object is `NftV1Factory`, at `objectIds.nftV1Factory`.

```ts
const { nftV1Factory } = client.sugar.getConfig().objectIds;
const { object } = await client.core.getObject({
	objectId: nftV1Factory,
	include: { content: true },
});

if (!object.content) {
	throw new Error('NFT factory did not return content.');
}

const factory = client.sugar.bcs.NftV1Factory.parse(object.content);
const specs = factory.specs.contents.map(({ value }) => ({
	id: value.id,
	name: value.name,
	description: value.description,
	url: value.url.url,
	price: value.price,
}));
```

- Keep the BCS field names when the product needs the full catalog.
- Convert `u64` fields such as `price`, `supply`, and `available` when displaying them.

## Ownership lookup

```ts
const { nftV1 } = client.sugar.getConfig().packageIds;
const nftType = client.sugar.bcs.NftV1.typeTag({ package: nftV1 });

const page = await client.core.listOwnedObjects({
	owner,
	type: nftType,
	include: { content: true },
});

const nfts = page.objects.map((object) => {
	if (!object.content) {
		throw new Error(`NFT ${object.objectId} did not return content.`);
	}
	return client.sugar.bcs.NftV1.parse(object.content);
});
```

- Ownership comes from the returned objects.
- To read the full collection, keep requesting pages while `page.hasNextPage` is true, passing `page.cursor` each time. A page with no matching objects does not mean the end.
- Parse `content` with `NftV1`; do not rely on `objectBcs` for object reads.
- Do not hard-code mainnet or testnet package ids, factory ids, or Move type strings.
