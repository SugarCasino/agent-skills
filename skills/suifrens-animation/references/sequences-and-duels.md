# Custom sequences and scripted duels

## Preset names and loading

- Animation configs, duel steps, `getPresetSequence` and `getPresetDurationMs` accept only `AnimationPresetName`, exported from `/animation`. The union follows every registered preset catalogue, so TypeScript reports a misspelled name.
- `getPresetSequence` returns the sequence directly, with no `undefined` to handle.
- Map outside input, such as a query parameter, to known names before passing it on. A cast hides an unknown name, which has no sequence at runtime.
- Renderers play core presets immediately and load each deferred catalogue on first use. Requests share that catalogue load, and a failed load can be retried independently.
- Synchronous `/animation` helpers use the full catalogue.

| Motion | Presets |
| --- | --- |
| Greeting | `wave`, `waveRight`, `doubleWave` |
| Greeting with raised arms at the end | `waveRightHeld`, `doubleWaveHeld` |
| Social gestures | `fistPump`, `shimmy`, `salute`, `bow` |
| Brief movement from rest | `idleCurious`, `idleNod`, `idleFidget`, `idleGreeting`, `idlePeek` |
| Sit, pause and rise | `sitRelaxed` |
| Walking head and legs | `walkLite` |
| Full stride with adjustable `playback.speed` | `walk`, `run`, `sprint` |
| Paired motions with matching end and start poses | `sit` → `stand`, `slide` → `crouch`, `knockdown` → `revive` |

For a single greeting that keeps its raised arm, use `animation={{ preset: 'waveRightHeld', holdOnComplete: true }}`. Keep the scene's choice of expressions, prop timing and world movement in the consumer.

## Still poses from motion

Call `sampleAnimationSequence({ sequence, time })` with the authored time in milliseconds. It returns a `Map` from animated part to its interpolated pose. Adjusting a sampled pose leaves the source sequence unchanged, even at exact keyframes.

```ts
import {
	getPresetSequence,
	sampleAnimationSequence,
} from '@sugarcasino/suifrens-display-system/animation';

const wave = getPresetSequence('waveRightHeld');
const still = {
	duration: 0,
	tracks: Array.from(
		sampleAnimationSequence({ sequence: wave, time: wave.duration / 2 }),
		([part, pose]) => ({
			part,
			keyframes: [{ at: 0, pose }],
		}),
	),
};
// Render with animation={{ sequence: still, holdOnComplete: true }}.
```

## Accessories during playback

- An accessory equipped on an animated limb joins the current pose.
- Keep the character mounted when replacing an accessory, to preserve the body's playback position.

## Custom part animation

```ts
import type { AnimationSequence } from '@sugarcasino/suifrens-display-system/animation';

const inspectProp = {
	name: 'inspectProp',
	duration: 600,
	tracks: [
		{
			part: 'head',
			keyframes: [
				{ at: 0, pose: { rotate: 0 } },
				{ at: 300, pose: { rotate: 8, translate: { x: 4, y: 1 } }, ease: 'easeInOut' },
				{ at: 600, pose: { rotate: 0 } },
			],
		},
	],
} satisfies AnimationSequence;
// Use animation={{ sequence: inspectProp, playback: { iterations: 1 } }}.
```

- Sequence `duration` and keyframe `at` values use milliseconds.
- Parts: `body`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `tail`, `fin`.
- Check the species' registered parts before relying on a `tail` or `fin`.
- Poses support rotation, translation and scale.
- On an arm track, set `armRoll: true` to turn the native hand and arm artwork at that keyframe while keeping the shoulder and grip in place. The other parts ignore this field.
- Keep animation in the library's part system so attached accessories follow their body parts.

Part pivots:

- `ANIMATION_PART_PIVOTS` gives the point each part rotates around, as `{ x, y }` in SVG units of the full-detail canvas. Read it to line up a prop or an overlay with a joint instead of copying coordinates.
- The values describe the resting character. Pose rotations already use them, so leave the pivot out of keyframes.

```ts
import { ANIMATION_PART_PIVOTS } from '@sugarcasino/suifrens-display-system/animation';

const { x, y } = ANIMATION_PART_PIVOTS.leftArm; // shoulder joint
```

Part detection:

- Animation finds parts only through `data-suifren-animation-part="<part>"` on rendered SVG groups. It does not detect parts from transform matrices.
- Native groups and the built-in accessory artwork already carry the attribute.
- Library SVG artwork that should follow a limb must name its group with the attribute.
- A custom accessory loaded through `renderOptions.assetSrc` moves as one unit. Set `renderOptions.animationPart` to choose its part; otherwise the renderer picks one from the accessory type.

## Ground shadows

- Enable the boolean `shadow` prop on the image, as in `<SuiFrenImage attributes={attributes} shadow animation={{ preset: 'jump' }} />`.
- A built-in preset supplies its own shadow behavior.
- For a custom sequence, set `shadow` (type `AnimationShadow`, from `/animation`) on the sequence.

| Sequence value | Behavior with the image shadow enabled | Examples |
| --- | --- | --- |
| `'static'` (default) | Keeps the standing footprint at its usual size and position. | Custom sequences that omit the field |
| `'projected'` | Projects the body's transformations onto the ground, following horizontal movement and rotation. | `death`, `death2`, `death3` |
| `'airborne'` | Shrinks and fades the footprint as the body rises. Animate negative `translate.y` on the `body` track and return to zero on landing. | `jump`, `walkJumpSit`, `celebrate`, `jackpot` |

## Duels

Built-in strikes (`punch`, `kick`, `melee`) trigger the reaction halfway through the attack. Set `target.delayMs` to override the contact time. Other attacks use a 140 ms default.

Import from `/battle`:

- `useDuelScript`
- `SuiFrenBattleSprite`
- `MinecraftHealthBar`
- the `DuelScript` and `DuelAttackStep` types, and the component and hook types

### Duel script

```ts
import type { DuelScript } from '@sugarcasino/suifrens-display-system/battle';

const script = {
	name: 'Demo duel',
	steps: [
		{
			type: 'attack',
			label: 'Left punches',
			attacker: { side: 'left', preset: 'punch', expression: 'angry' },
			target: { damage: 2, preset: 'hit', delayMs: 140 },
			afterMs: 140,
		},
		{ type: 'death', label: 'Right falls', side: 'right', preset: 'death' },
		{ type: 'victory', label: 'Left wins', side: 'left', iterations: 3 },
	],
} satisfies DuelScript;
```

- Steps are `wait`, `pose`, `attack`, `death` and `victory`.
- Reaching 0 health does not end a fighter: add a `death` step for the loser before `victory`.
- Do not give a target side, because the attack target is always the opposite fighter.
- Put attacker options in `attacker` and impact options in `target`.
- Victory uses `iterations` (default five).
- For scenes that show an on-chain game result, build the script from the verified result, because the animation cannot determine the outcome.

### `useDuelScript` hook

Call `useDuelScript({ script, baseExpression: { left: 'happy', right: 'happy' }, ...options })` in a React component. It returns `{ state, restart, stop, reset }`. Options: `maxHealth` and `initialHealth` (a number or `{ left, right }`, max defaults to 20), `idlePreset` (default `'idle'`), `autoStart` (default `true`) and `disabled`.

- Disabling the hook or turning off `autoStart` during automatic playback stops the duel and clears `state.running`.
- `restart()` still works in manual mode.
- Unmounting the component cancels a running duel, including one started with `restart()` in manual mode.
- An inline `script` object whose steps are unchanged does not restart the duel on re-render.
- Changing the steps, `script.name`, the base expressions, health values or `idlePreset` restarts automatic playback.
- `state.left` and `state.right` are the source of each fighter's health, maximum health, expression and animation. Pass them to the battle sprite with the matching attributes, and use the same health state in its `healthBar`; do not keep a second counter.
- `state.phase` is a `DuelPhase`: `'ready'`, the type of the current step, `'complete'` or `'error'`. Use it for logic.
- `state.label` is the `label` of the current step, or the script name before the duel starts. To always show a text, use `state.label ?? state.phase`.

### `SuiFrenBattleSprite` component

Owns its embedded renderer, facing transform and optional health bar. Use it, without `healthBar`, for any fighter that needs facing, so you never re-create its mirror transform.

Props:

- `attributes`
- `animation`
- `facing`
- `size`
- `shadow` (default `true`)
- `healthBar` (`MinecraftHealthBarProps`)
- `imageStyle`
- `hitFlashTrigger`
- `style`

- Omit `healthBar` to render no health bar. Pass `healthBar={{ health: state.left.health, maxHealth: state.left.maxHealth, label }}` for a fighter.
- It has no accessory or gesture props.
- Change `hitFlashTrigger` for each hit to flash without remounting the animated fighter.
- Each sprite generates its own hit-flash filter id, so several sprites can share a page. Do not reference that id.
- A string `imageStyle.filter` is kept and combined with the flash.

### `MinecraftHealthBar` component

Props:

- `health`
- `maxHealth` (default 20)
- `hearts` (default 10)
- `size`
- `label`
- `showNumbers`
- `style`

- A fractional `hearts` value is rounded down.
- Health is split evenly across the drawn hearts with half-heart steps.
