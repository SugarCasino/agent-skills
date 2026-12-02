# Custom sequences and scripted duels

Import `AnimationPresetName` from `/animation` to validate built-in core and battle preset names with `satisfies AnimationPresetName`. The union follows every registered preset catalogue; lookup APIs still accept dynamic strings and return no sequence for unknown names. Renderers play core presets immediately and load each deferred catalogue on first use. Requests share that catalogue load, and a failed load can be retried independently. Synchronous `/animation` helpers use the full catalogue.

During playback, an accessory equipped on an animated limb joins the current pose. Keep the character mounted when replacing an accessory to preserve the body’s playback position.

## Custom part animation

```ts
import type { AnimationSequence } from '@sugarcasino/suifrens-display-system/animation';

const nod = {
	name: 'nod',
	duration: 600,
	tracks: [
		{
			part: 'head',
			keyframes: [
				{ at: 0, pose: { rotate: 0 } },
				{ at: 300, pose: { rotate: 8 }, ease: 'easeInOut' },
				{ at: 600, pose: { rotate: 0 } },
			],
		},
	],
} satisfies AnimationSequence;
// Use animation={{ sequence: nod, playback: { iterations: 1 } }}.
```

Sequence duration and keyframe `at` values use milliseconds. Parts are `body`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `tail`, and `fin`. Check the species' registered parts before relying on a tail or fin. Pose values support rotation, translation and scale. Keep animation in the library's part system so attached accessories follow the appropriate body parts.

Animation finds parts only through `data-suifren-animation-part="<part>"` on rendered SVG groups; it does not detect parts from transform matrices. Native groups and the built-in accessory artwork already carry the attribute. Library SVG artwork that should follow a limb must name its group with it. A custom accessory loaded through `renderOptions.assetSrc` moves as one unit: set `renderOptions.animationPart` to choose its part, otherwise the renderer picks one from the accessory type.

## Ground shadows

Enable the boolean `shadow` prop on the image, for example `<SuiFrenImage attributes={attributes} shadow animation={{ preset: 'jump' }} />`. A built-in preset supplies its own shadow behavior. For a custom sequence, check that the installed package exposes `AnimationSequence.shadow` in `/animation`, then set the field on the sequence. Its public type is `AnimationShadow`.

| Sequence value | Behavior with the image shadow enabled | Examples |
| --- | --- | --- |
| `'static'` (default) | Keeps the standing footprint at its usual size and position. | Custom sequences that omit the field |
| `'projected'` | Projects the body's transformations onto the ground, following horizontal movement and rotation. | `death`, `death2`, `death3` |
| `'airborne'` | Shrinks and fades the footprint as the body rises. Animate negative `translate.y` on the `body` track and return to zero on landing. | `jump`, `walkJumpSit` |

When updating a custom sequence with `shadow: 'falling'`, use `shadow: 'projected'`.

## Duels

Import `useDuelScript`, `SuiFrenBattleSprite`, and `MinecraftHealthBar` from `/battle`. Import `DuelScript`, `DuelAttackStep`, and component/hook types from `/battle`.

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
		{ type: 'victory', label: 'Left wins', side: 'left', iterations: 3 },
	],
} satisfies DuelScript;
```

The attack target is always the opposite fighter. Do not supply an explicit target side. Attacker options belong in `attacker`; impact options belong in `target`. Victory uses `iterations` (default five).

Call `useDuelScript({ script, baseExpression: { left: 'happy', right: 'happy' }, ...options })` in a React component. It returns `{ state, restart, stop, reset }`. Disabling the hook or turning off `autoStart` during automatic playback stops the duel and clears `state.running`. You can still call `restart()` in manual mode. Unmounting the component cancels a running duel, including one started with `restart()` in manual mode. An inline `script` object whose steps are unchanged does not restart the duel on re-render. Changing the steps, `script.name`, the base expressions, health values or `idlePreset` restarts automatic playback.

Use `state.left` and `state.right` as the source of each fighter's health, maximum health, expression and animation. Pass those to the battle sprite with the matching attributes. Use that same health state for the health bar. The hook controls the scene's animation. For scenes that show an on-chain game result, build the script from the verified result; the animation cannot determine the outcome.

`SuiFrenBattleSprite` owns its embedded renderer, facing transform and health bar. It accepts `attributes`, `animation`, `health`, `maxHealth`, `label`, `facing`, `size`, `shadow` (default `true`), `healthBarProps`, `imageStyle`, `hitFlashTrigger` and `style`; it has no accessory or gesture props. Change `hitFlashTrigger` for each hit to flash without remounting the animated fighter. Each sprite generates its own hit-flash filter id, so several sprites can share a page; do not reference that id. A string `imageStyle.filter` is kept and combined with the flash.

`MinecraftHealthBar` takes `health`, `maxHealth` (default 20), `hearts` (default 10), `size`, `label`, `showNumbers` and `style`. A fractional `hearts` value is rounded down, and health is split evenly across the drawn hearts with half-heart steps.
