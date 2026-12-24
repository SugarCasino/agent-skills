---
name: suifrens-animation
description: Use when adding Suifrens animation with @sugarcasino/suifrens-display-system, such as playback configuration, iterations, play state, triggers, custom part sequences, ground shadows, timing helpers, battle sprites, health bars, or useDuelScript attack, death and victory steps (static portraits, accessories and gestures belong to suifrens-display). Use this whenever a Suifren should move, react, fight, or replay an action.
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
3. Use a built-in preset for reusable motion. Import animation types, `getPresetSequence`, `getPresetDurationMs` and `sampleAnimationSequence` from `/animation`. It also exports `ANIMATION_PART_PIVOTS`, `normalizePlayback`, `clamp` and `nowMs`.
4. Read [references/sequences-and-duels.md](references/sequences-and-duels.md) for shared presets, sampled still poses, custom sequences, part pivots, ground shadows and duels.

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
- Omitted: playback starts.

`playback` fields:

- `iterations`: counts directional passes. Defaults to one. Accepts `'infinite'`.
- `alternate: true`: reverses every other pass.
- Change `playback.speed` on a running `sprint` to adjust the pace while preserving the stride. Keep `trigger` stable. Leave `alternate` off for forward gaits.

Other controls, all inside `animation`:

- `trigger`: changing it restarts the timeline, which replays an action without remounting the character.
- Set `playState` to `'paused'` and `startAt` to `'end'` for a static final pose. Set `direction` to `'reverse'` for backwards playback.
- Use `transitionMs` to adjust the blend between running sequences. The default is 140 ms. Zero gives an immediate cut.

## Gotchas

- Head-only portraits ignore gestures.
- Changing `trigger` does not start an `'idle'` animation. Switch `playState` to `'running'` (or omit it) when the action happens.
- Read preset timing with `getPresetDurationMs({ preset, playback })` instead of copying duration constants, so timing stays in sync with the library.
- Type preset names held in your own variables as `AnimationPresetName`, because configs, duel steps and lookups reject a plain `string`. Do not promise a preset based only on a natural-language action name.
- `getPresetDurationMs` returns `null` for infinite playback, so handle that case before scheduling a timer.
- Playback pauses on its own while the page is hidden, the image is off-screen or the user prefers reduced motion. Do not add your own visibility handling.
- For a single defeat, use `animation={{ preset: 'death', holdOnComplete: true }}` to play once and keep the landing pose. The other variants are `death2` and `death3`.

## Implementation checklist

- The consumer's typecheck and build pass.
- In the browser, both species (when relevant) pause and resume, replay on trigger, complete finite playback, and mirror limbs at turn endpoints.
- Duels have correct impact timing, damage, restart and reset, and victory iterations.
