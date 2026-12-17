# Fastify SVG and PNG rendering

The [Fastify example in ts-sdks](https://github.com/SugarCasino/ts-sdks/tree/main/packages/suifrens-display-system/examples/fastify) serves static Suifren and accessory images.

- The example has no game or transaction endpoints.
- Static image responses do not play browser animation timelines.
- It is a repository example, not a hosted API or a package export. Read its README and current source before changing its server behavior.

## Start the example

From the ts-sdks repository root, use its Node.js and pnpm versions:

```bash
pnpm install
pnpm --dir packages/suifrens-display-system run build
pnpm --filter @sugarcasino/suifrens-fastify dev --network testnet
```

- The server listens on port 3000. Reuse a running instance if it already has the required configuration.
- `--network` accepts only `mainnet` and `testnet`. Omitting it selects mainnet.
- Watch restarts preserve the network choice.
- When you give an image URL, add that fetching it needs only HTTP: no TypeScript SDK, wallet or transaction. Running the server from the ts-sdks clone does not make its consumers need the SDK, and Sui object IDs in the URL make them assume they must sign in.
- The server needs no private key, database or `.env`.
- Suifren reads require access to the public Sui fullnode over gRPC.

## Routes and identifiers

| Route                          | Response                                        |
| ------------------------------ | ----------------------------------------------- |
| `GET /`                        | Health check: `{"ok":true}`                     |
| `GET /suifrens/:suifrenId/svg` | Capy or Bullshark SVG with equipped accessories |
| `GET /suifrens/:suifrenId/png` | The same character as PNG                       |
| `GET /accessories/:name/svg`   | Catalogue accessory on an incognito character   |
| `GET /accessories/:name/png`   | The same accessory preview as PNG               |

`:suifrenId`:

- Use the individual NFT's full object ID from the selected network. A wallet address, package ID or collection type does not work.
- If the user gives only a collection URL, find a verified individual object ID; do not reuse the package address.
- Accepts 1 to 64 hexadecimal digits with an optional `0x` prefix and is normalized before the read. Other IDs return HTTP 400 before any Sui read.

`:name`:

- Use the case-sensitive catalogue name. URL-encode spaces and special characters.

Limits:

- A server instance runs up to four renders concurrently across routes and formats. On HTTP 503, honor the `Retry-After` header (one second) before retrying.
- Each Suifren render reads up to eight pages of 32 dynamic fields and looks up at most 32 equipped accessories. A scan that exceeds these limits returns HTTP 500.
- An accessory that disappears after it is listed is skipped.

## Query parameters

| Parameter | Formats     | Default | Accepted values                                              |
| --------- | ----------- | ------- | ------------------------------------------------------------ |
| `width`   | PNG         | 1024 px | Integer from 1 to 4096; height follows the SVG's proportions |
| `logo`    | SVG and PNG | omitted | `sui` or `sugar`; omit for no logo                           |
| `shadow`  | SVG and PNG | `true`  | `true` or `false` to show or hide the shadow                 |

- Defaults apply to both accessories and Suifrens.
- PNG backgrounds are transparent.
- SVG responses use `image/svg+xml`; PNG responses use `image/png`.

```text
http://localhost:3000/accessories/soccer%20team%20shirt/png?width=512&shadow=false
http://localhost:3000/suifrens/OBJECT_ID/svg?logo=sugar&shadow=false
```

Replace `OBJECT_ID` with a verified NFT object ID.

## Errors

| Condition | Status |
| --- | --- |
| Invalid query values, including `logo=false`, `logo=true`, unknown logo names, a repeated `logo` parameter | `400` |
| Invalid `width` (returned before any Sui read or render) | `400` |
| Invalid `:suifrenId` (returned before any Sui read) | `400` |
| Missing or deleted objects, unknown accessory names | `404` |
| Read or rendering failures, dynamic-field scan over the limits | `500` |
| All four render slots are busy; honor `Retry-After: 1` before retrying | `503` |
