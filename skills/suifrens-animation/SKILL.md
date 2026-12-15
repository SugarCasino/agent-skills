---
name: suifrens-animation
description: Use when adding Suifrens animation with @sugarcasino/suifrens-display-system, such as playback configuration, iterations, play state, triggers, custom part sequences, ground shadows, timing helpers, battle sprites, health bars, or useDuelScript attack and victory steps (static portraits, accessories and gestures belong to suifrens-display). Use this whenever a Suifren should move, react, fight, or replay an action.
license: MIT
metadata:
  author: sugar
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

1. Confirm the task needs motion. Character attributes, renderers, accessories and static gestures need no animation timeline; use [suifrens-display](../suifrens-display/SKILL.md) for them.
2. Configure `SuiFrenImage` playback as described in [Image playback](#image-playback).
3. Import animation types, `getPresetSequence` and `getPresetDurationMs` from `/animation`. It also exports `normalizePlayback`, which applies the library's playback defaults (compare normalized playback rather than raw options), and the `clamp` and `nowMs` helpers used by duel and movement loops. Do not copy them.
4. Read [references/sequences-and-duels.md](references/sequences-and-duels.md) before writing a custom sequence, a ground shadow or a duel.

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

`playState` values:

- `'idle'`: do not start.
- `'running'`
- `'paused'`
- `'stopped'`
- Omitted: playback starts.

`playback` fields:

- `iterations`: counts directional passes. Defaults to one. Accepts `'infinite'`.
- `alternate: true`: reverses every other pass.
- `speed`: keep it in `playback`.

Other controls, all inside `animation`:

- `trigger`: changing it restarts the timeline, which replays an action without remounting the character.
- `direction`, `startAt`, `holdOnComplete`, `transitionMs`.

## Gotchas

- Head-only portraits ignore gestures.
- Read preset timing with `getPresetDurationMs(preset, playback)` instead of copying duration constants, so timing stays in sync with the library.
- Validate preset names, because `getPresetSequence` can return `undefined` and the duration helper returns `null` for unknown presets or infinite playback. Do not promise a preset based only on a natural-language action name.
- Storybook labels the three death previews `(Loop)` and sets `playback.iterations` to `'infinite'` for them. For a single defeat in a game, use `animation={{ preset: 'death', holdOnComplete: true }}` to play once and keep the landing pose. The other variants are `death2` and `death3`.

## Implementation checklist

- The consumer's typecheck and build pass.
- In the browser, both species (when relevant) pause and resume, replay on trigger, complete finite playback, and mirror limbs at turn endpoints.
- Playback integration changes handle visibility changes and unmount cleanup.
- Duels have correct impact timing, damage, restart and reset, and victory iterations.
