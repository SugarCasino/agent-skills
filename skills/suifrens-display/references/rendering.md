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

Imports:

- Use the root `SuiFrenImage` for both species.
- Import types from their feature entries. Do not import private `src` or `dist` files.

Species:

- `SuiFrenAttributes` is a union distinguished by `earShape` for capys and `finStyle` for bullsharks. Do not add a synthetic `species` property to the attributes.
- `SuiFrenSpecies` is the separate `'capy' | 'bullshark'` union used by APIs that request a species.

Attribute values:

| Field or type | Source |
| --- | --- |
| `mainColor`, `secondaryColor` | palette keys from `COLORS` in `/colors`, without a leading `#` |
| skins | `SUIFREN_SKINS` from `/attributes` |
| ear shapes | `EAR_GENE_TO_EAR_SHAPE` from `/attributes` |
| bullshark fin styles | `BULLSHARK_FIN_STYLES` from `/attributes` |
| gestures | `SUIFREN_GESTURES` and `SuiFrenGesture` from `/attributes` |
| expressions | `ALL_EXPRESSIONS`, `POSITIVE_EXPRESSIONS`, or `NEGATIVE_EXPRESSIONS` from `/expressions` |
| shared color, skin and expression fields | `SuiFrenAppearance` from `/attributes` |

- Each color has one key. Chino is `d5cbb1`, and there is no underscore-prefixed variant.
- Write hexadecimal color literals in lowercase, including values without `#`.
- Both species share the `SuiFrenSkin` and `SuiFrenExpression` types.
- Preserve the original spelling of catalogue values.

Shadow:

- Both React image renderers hide the ground shadow by default. Pass the boolean `shadow` prop to show it.
- In an animated image, the selected sequence controls how the visible shadow moves.

## External assets and SVG exports

- The root renderer uses cacheable external accessory SVGs.
- The `/embed` entry embeds catalogue artwork. Use it for standalone SVG markup.

- Both renderers apply the active species' placement to catalogue accessories and kits.
- Server-side static markup does not run animation effects.

Accessory `renderOptions`, supported in both renderers:

- `assetSrc`: overrides ordinary catalogue artwork. The embedded renderer still references an override directly, so a remote URL stays external. Supply a self-contained SVG data URL if an export must work offline.
- `viewport`: `{ x, y, width, height }` in character SVG units, to override accessory framing. Without it, a VIP catalogue crown keeps its padded framing even with a custom image URL.
- `placement`: per species, to shift, rotate or scale accessory artwork, for example `{ bullshark: { x: 40, y: -20 } }`. Accepts `x`, `y`, `rotation` in degrees, uniform `scale`, and `originX`/`originY`, which default to the center of the character canvas.

- Check asset URLs in the consumer's built app too, because a sibling source alias can hide broken ones.

## Accessories, kits and gestures

### Accessories

- Pass catalogue entries or custom `SuiFrenAccessory` objects from `/accessories` with `name`, `type`, `category` and `renderOptions`.
- Use optional access for missing slots returned by `getAccessoriesByType`.
- Without `renderOptions.assetSrc`, an accessory renders only when its `name` is an exact catalogue name. Other names, including inherited object keys such as `constructor`, render nothing.

Exports:

- `/accessories`: `ACCESSORIES`, `VIP_CROWN_ACCESSORIES`, `VIP_CROWN_ACCESSORY_NAMES`, `getAccessoriesByType`.
- `/kits`: `buildRunnerAccessories`, `resolveRunnerKit`, `SOCCER_TEAM_KITS`, `resolveSoccerCountryCode`, `resolveSoccerTeamKit`, and the types `RunnerKitOptions`, `SoccerTeamKit`, `SoccerTeamPattern`, `SoccerTeamSide`, `SoccerTeamCountryCode`.

### Runner kit

```tsx
import { buildRunnerAccessories } from '@sugarcasino/suifrens-display-system/kits';

const outfit = buildRunnerAccessories({ color: '#ec7da6', number: 3, mirrorBib: true });
// Pass outfit as the image component's accessories array.
```

- `color` is a six-digit hex value with a leading `#`, such as `'#ec7da6'`. `number` (the bib) is an integer from 1 to 99. Invalid values fall back to library defaults.
- Set `mirrorBib` when the consumer mirrors the whole character.
- Both species use the same runner kit options. The shirt sleeves follow their own arms, and each shoe follows its leg.

### Kits in `renderOptions.kit`

- Put outfit options in `renderOptions.kit`, such as `{ type: 'runner', color: '#ec7da6', number: 3 }` or `{ type: 'soccer', country: 'FR', side: 'away' }`.
- For soccer, choose either `country` for a catalogue preset or `team` for a custom soccer kit.
- Keep football game country IDs separate from visual kit country codes.
- `GLOBAL` is a built-in preset. Select it with `{ type: 'soccer', country: 'GLOBAL' }`, or reuse the resolved kit as `{ type: 'soccer', team: resolveSoccerTeamKit({ team: 'GLOBAL' }) }`.

A custom `SoccerTeamKit` from `/kits` contains:

- `code`: one to four uppercase letters or digits.
- `primary`, `secondary`, `accent`: six-digit hex colors with a leading `#`.
- `pattern`: typed as `SoccerTeamPattern`, such as `'vertical'`, `'hoops'` or `'sash'`.

- The resolver swaps primary and secondary colors for `side: 'away'` and retains only the declared team fields.
- The renderer generates its own SVG identifiers.

### Gestures

- The shared static `gesture` prop accepts `'thumbs_up'`, `'thumbs_down'`, and `'point'`, listed in `SUIFREN_GESTURES`. Build gesture selectors from that list.
- Gestures work on both full-body species and both image renderers. Shirts and runner kits follow the raised arm automatically.
- A held object takes precedence over a gesture.
- Head portraits ignore gestures.
- Static gestures do not require an animation timeline.

## Rendered markup

Select rendered elements only through these `data-suifren-*` attributes:

- `data-suifren-gesture`: uses the React prop values verbatim, for example `[data-suifren-gesture="thumbs_up"]`.
- `data-suifren-animation-part`: on animated body, head, limb, tail and fin groups.
- `data-suifren-boot-side="left"` or `"right"`: on goth boots.

- Runner kit artwork carries no marker attribute.
- Do not query internal ids or transform matrices, because unreferenced artwork ids are removed.
