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

## Default workflow

1. Confirm the task needs motion. Use [suifrens-display](../suifrens-display/SKILL.md) for character attributes, renderers, accessories and static gestures, which need no animation timeline.
2. Configure `SuiFrenImage` playback as described in [Image playback](#image-playback).
3. Import animation types, `getPresetSequence` and `getPresetDurationMs` from `/animation`.
4. For custom sequences, ground shadows or duels, read [references/sequences-and-duels.md](references/sequences-and-duels.md).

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

## Gotchas

- Head-only portraits ignore gestures.
- Read preset timing with `getPresetDurationMs(preset, playback)` instead of copying duration constants.
- Validate preset names: `getPresetSequence` can return `undefined`, and the duration helper returns `null` for unknown presets or infinite playback. Do not promise a preset based only on a natural-language action name.
- Storybook labels the three death previews `(Loop)` and sets `playback.iterations` to `'infinite'` for them. For a single defeat in a game, use `animation={{ preset: 'death', holdOnComplete: true }}` to play once and keep the landing pose. The other variants are `death2` and `death3`.

## Implementation checklist

- The consumer's typecheck and build pass.
- In the browser, both species (when relevant) pause and resume, replay on trigger, complete finite playback, and mirror limbs at turn endpoints.
- Playback integration changes handle visibility changes and unmount cleanup.
- Duels have correct impact timing, damage, restart and reset, and victory iterations.
- No duplicate Storybook or dev servers were started, and the servers started for the check are stopped.
