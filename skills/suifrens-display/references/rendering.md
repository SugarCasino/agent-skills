# Rendering API

## Imports and attributes

```tsx
import { SuiFrenImage } from '@sugarcasino/suifrens-display-system';
import type { CapyAttributes } from '@sugarcasino/suifrens-display-system/attributes';
import { SuiFrenImage as EmbeddedSuiFrenImage } from '@sugarcasino/suifrens-display-system/embed';

const attributes = {
	mainColor: 'a17e52',
	secondaryColor: 'd5cbb1',
	skin: 'basic',
	expression: 'happy',
	earShape: 'default',
} satisfies CapyAttributes;

export function Portrait() {
	return <SuiFrenImage attributes={attributes} detail="head" renderSize={128} />;
}

export function ExportableCharacter() {
	return <EmbeddedSuiFrenImage attributes={attributes} renderSize={512} />;
}
```

Use the root `SuiFrenImage` for both species. Import types from their feature entries. Do not import private `src` or `dist` files.

`SuiFrenAttributes` is a union distinguished by `earShape` for capys and `finStyle` for bullsharks. Do not add a synthetic `species` property to the attributes. `SuiFrenSpecies` is the separate `'capy' | 'bullshark'` union used by APIs that request a species.

Use palette keys from `COLORS` in `/colors`, without a leading `#`, for `mainColor` and `secondaryColor`. Each color has one key; Chino is `d5cbb1`, and there is no underscore-prefixed variant. Write hexadecimal color literals in lowercase, including values without `#`. Use `SUIFREN_SKINS` and `EAR_GENE_TO_EAR_SHAPE` from `/attributes`, and `ALL_EXPRESSIONS`, `POSITIVE_EXPRESSIONS`, or `NEGATIVE_EXPRESSIONS` from `/expressions`. Both species share `SuiFrenSkin` and `SuiFrenExpression` types. Import `SuiFrenAppearance` from `/attributes` for their shared color, skin and expression fields. Preserve the original spelling of catalogue values.

Both React image renderers hide the ground shadow by default. Pass the boolean `shadow` prop to show it. For an animated image, the selected sequence controls how the visible shadow moves. The Fastify HTTP example enables shadows by default.

## External assets and SVG exports

The root renderer uses cacheable external accessory SVGs. The `/embed` entry embeds catalogue artwork and is the choice for standalone SVG markup. Both renderers apply the active species’ placement to catalogue accessories and kits. Server-side static markup does not run animation effects.

An explicit accessory `renderOptions.assetSrc` overrides ordinary catalogue artwork in both renderers. The embedded renderer still references an explicit override directly: a remote URL is not made self-contained. Supply a self-contained SVG data URL if an export must work offline. The renderer loads any URL it receives, so never build `assetSrc` from untrusted input; allow only URLs and data URLs the consumer controls. Check asset URLs in the consumer's built app too; a sibling source alias can hide broken URLs.

Set `renderOptions.viewport` to `{ x, y, width, height }` in character SVG units to override accessory framing in either renderer. Otherwise, a VIP catalogue crown keeps its padded framing even with a custom image URL.

Set `renderOptions.placement` per species to shift, rotate or scale accessory artwork in either renderer, for example `{ bullshark: { x: 40, y: -20 } }`. It accepts `x`, `y`, `rotation` in degrees, uniform `scale`, and `originX`/`originY`, which default to the center of the character canvas.

## Accessories, kits and gestures

Pass catalogue entries or custom `SuiFrenAccessory` objects from `/accessories` with `name`, `type`, `category` and `renderOptions`. Use optional access for missing slots returned by `getAccessoriesByType`. Without `renderOptions.assetSrc`, an accessory renders only when its `name` is an exact catalogue name; other names, including inherited object keys such as `constructor`, render nothing.

Import `ACCESSORIES`, `VIP_CROWN_ACCESSORIES`, `VIP_CROWN_ACCESSORY_NAMES` and `getAccessoriesByType` from `/accessories`. Import `buildRunnerAccessories`, `resolveRunnerKit`, `SOCCER_TEAM_KITS`, `resolveSoccerCountryCode`, `resolveSoccerTeamKit` and the `RunnerKitOptions`, `SoccerTeamKit`, `SoccerTeamPattern`, `SoccerTeamSide` and `SoccerTeamCountryCode` types from `/kits`.

```tsx
import { buildRunnerAccessories } from '@sugarcasino/suifrens-display-system/kits';

const outfit = buildRunnerAccessories({ color: '#ec7da6', number: 3, mirrorBib: true });
// Pass outfit as the image component's accessories array.
```

Runner colors use six-digit hex values and bib numbers use integers from 1 to 99. Invalid values use library defaults. Set `mirrorBib` when the consumer mirrors the whole character. The helper supports both species and preserves separate leg layers.

Put outfit options in `renderOptions.kit`, such as `{ type: 'runner', color: '#ec7da6', number: 3 }` or `{ type: 'soccer', country: 'FR', side: 'away' }`. Choose either `country` for a catalogue preset or `team` for a custom soccer kit. Keep football game country IDs separate from visual kit country codes.

A custom `SoccerTeamKit` from `/kits` contains `code` (one to four uppercase letters or digits), `primary`, `secondary`, and `accent` (six-digit hex colors with a leading `#`), and a `pattern` typed as `SoccerTeamPattern`, such as `'vertical'`, `'hoops'` or `'sash'`. The resolver swaps primary and secondary colors for `side: 'away'` and retains only the declared team fields. The renderer generates its own SVG identifiers.

`GLOBAL` is a built-in preset. Use `{ type: 'soccer', country: 'GLOBAL' }` to select it directly, or reuse the resolved kit as `{ type: 'soccer', team: resolveSoccerTeamKit('GLOBAL') }`.

The shared static `gesture` prop accepts `'thumbs_up'`, `'thumbs_down'`, and `'point'`. Gestures work on both full-body species and both image renderers. A held object takes precedence, and head portraits ignore gestures. Static gestures do not require an animation timeline.

## Rendered markup

The SVG `data-suifren-gesture` attribute uses the React prop values verbatim. Use selectors such as `[data-suifren-gesture="thumbs_up"]` or `[data-suifren-gesture="thumbs_down"]`.

Select rendered elements only through the `data-suifren-*` attributes: `data-suifren-gesture`, `data-suifren-animation-part` on animated body, head, limb, tail and fin groups, and `data-suifren-boot-side="left"` or `"right"` on goth boots. Runner kit artwork carries no marker attribute. Unreferenced artwork ids are removed, so do not query internal ids or transform matrices.
