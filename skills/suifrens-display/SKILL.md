---
name: suifrens-display
description: Use when rendering @sugarcasino/suifrens-display-system characters in React, standalone SVG exports, or its Fastify SVG/PNG server, including capy and bullshark attributes, external or embedded SVG accessories, palettes, skins, expressions, static gestures, and runner or football kits (playback and duels belong to suifrens-animation, NFT V1 reads and mints to sugar-nft).
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Render Suifrens characters
  tags:
    - sugar
    - sui
    - suifrens
    - react
    - svg
---

# Suifrens display

Render the native SVG characters through the public exports and types of `@sugarcasino/suifrens-display-system`. Keep character artwork and accessory geometry in the library; do not redraw characters or patch installed output.

- For attributes, renderer choice, accessories, kits and gestures, read [references/rendering.md](references/rendering.md).
- For the Fastify example, HTTP image URLs, network selection, PNG dimensions, logos or shadows, read [references/http-rendering.md](references/http-rendering.md).
- For motion, playback or battles, use [suifrens-animation](../suifrens-animation/SKILL.md).

## Boundaries

The package covers character appearance only. Wallet connections, NFT ownership reads and minting are out of scope; [sugar-nft](../sugar-nft/SKILL.md) covers Sugar NFT V1. Use the Suifrens schema for character attributes.

Never build an accessory `renderOptions.assetSrc` from untrusted input. The renderer loads any URL it receives, so allow only URLs and data URLs the consumer controls.

Fix library defects in `SugarCasino/ts-sdks`, under `packages/suifrens-display-system`, following its contribution instructions. Do not edit `node_modules` or compiled `dist`, and do not add dependency patches. A consumer integration request does not authorize publishing a library release.

## Verification

Run the consumer's typecheck and build for changed imports and props. Inspect the relevant species at the intended size, including head and full rendering and accessories. For SVG exports, confirm the output can resolve every referenced image.
