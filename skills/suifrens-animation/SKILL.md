---
name: suifrens-animation
description: Use when adding Suifrens animation with @sugarcasino/suifrens-display-system, such as playback configuration, iterations, play state, triggers, custom part sequences, ground shadows, timing helpers, battle sprites, health bars, or useDuelScript attack and victory steps (static portraits, accessories and gestures belong to suifrens-display).
license: MIT
metadata:
  author: sugar
  version: '1.0.0'
  short-description: Animate Suifrens and scripted duels
  tags:
    - sugar
    - sui
    - suifrens
    - animation
    - duels
---

# Suifrens animation and duels

Use [suifrens-display](../suifrens-display/SKILL.md) for character attributes, renderers, accessories and static gestures, which need no animation timeline. Head-only portraits ignore gestures.

## Image playback

The `SuiFrenImage` from both entry points accepts a single `animation` object with exactly one source, `preset` or a custom `sequence`. Omit `animation` or pass `null` for a static image.

```tsx
<SuiFrenImage
	attributes={attributes}
	animation={{
		preset: 'walk',
		playback: { iterations: 'infinite', speed: 1 },
	}}
/>
```

- `playState` is `'idle'` (do not start), `'running'`, `'paused'` or `'stopped'`. Without it, playback starts.
- `playback.iterations` counts directional passes; it defaults to one and accepts `'infinite'`. `alternate: true` reverses every other pass. Keep `speed` in `playback`.
- Changing `trigger` restarts the timeline, which replays an action without remounting the character.
- Keep `direction`, `startAt`, `holdOnComplete`, and `transitionMs` inside `animation` when used.

Import animation types, `getPresetSequence` and `getPresetDurationMs` from `/animation`. Read preset timing with `getPresetDurationMs(preset, playback)` instead of copying duration constants. Validate preset names: `getPresetSequence` can return `undefined`, and the duration helper returns `null` for unknown presets or infinite playback. Do not promise a preset based only on a natural-language action name.

Storybook labels the three death previews `(Loop)` and sets `playback.iterations` to `'infinite'` for them. For a single defeat in a game, use `animation={{ preset: 'death', holdOnComplete: true }}` to play once and keep the landing pose. The other variants are `death2` and `death3`.

For custom sequences, ground shadows or duels, read [references/sequences-and-duels.md](references/sequences-and-duels.md).

## Verification

Run the consumer's typecheck and build. In the browser, check both species when relevant, pause and resume, trigger replay, finite completion and mirrored limbs at turn endpoints. When changing playback integration, check visibility changes and unmount cleanup. For duels, verify impact timing, damage, restart and reset, and victory iterations. Do not start duplicate Storybook or dev servers, and stop the servers you started for the check.
