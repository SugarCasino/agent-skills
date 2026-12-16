---
name: suifrens-display
description: Use when rendering @sugarcasino/suifrens-display-system characters in React, standalone SVG exports, or its Fastify SVG/PNG server, including capy and bullshark attributes, external or embedded SVG accessories, palettes, skins, expressions, static gestures, and runner or football kits (playback and duels belong to suifrens-animation, NFT V1 reads and mints to sugar-nft). Use this whenever app code or a server shows a Suifren, capy, or bullshark image, even if the user does not name the package.
license: MIT
metadata:
  author: sugar
  short-description: Render Suifrens characters
  tags:
    - sugar
    - sui
    - suifrens
    - react
    - svg
---

# Suifrens display

## Default workflow

1. Read [references/rendering.md](references/rendering.md) before choosing attributes, a renderer, accessories, kits or gestures. Use the Suifrens schema for character attributes.
2. Read [references/http-rendering.md](references/http-rendering.md) before working with the Fastify example, HTTP image URLs, network selection, PNG dimensions, logos or shadows.
3. Render the native SVG characters through the public exports and types of `@sugarcasino/suifrens-display-system`.

## Routing

The package covers character appearance only.

- Motion, playback or battles: [suifrens-animation](../suifrens-animation/SKILL.md).
- Sugar NFT V1 ownership reads and minting: [sugar-nft](../sugar-nft/SKILL.md).
- Wallet connections: out of scope.
- Library defects: fix them in `SugarCasino/ts-sdks`, under `packages/suifrens-display-system`, following its contribution instructions.

## Gotchas

- Keep character artwork and accessory geometry in the library. Do not redraw characters or patch installed output.
- Do not edit `node_modules` or compiled `dist`, and do not add dependency patches.
- When someone consumes the Fastify example's image URLs, tell them they need only HTTP: no TypeScript SDK, wallet or transaction. Users who see Sui object IDs in the URL tend to assume they must sign in or install the SDK.
- The `logo` query takes only `sui` or `sugar`. Omit it for no logo; `logo=true` and `logo=false` return 400, which is easy to miss because other flags such as `shadow` take booleans.
- Never build an accessory `renderOptions.assetSrc` from untrusted input. The renderer loads any URL it receives, so allow only URLs and data URLs the consumer controls.

## Implementation checklist

- The consumer's typecheck and build pass for changed imports and props.
- The relevant species looks right at the intended size, in head and full rendering, with its accessories.
- SVG exports can resolve every referenced image.
