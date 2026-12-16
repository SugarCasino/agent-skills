# AGENTS.md

## Repository overview

This repository contains skills for coding agents building with Sugar on Sui. The skills cover SDK integration, running the MCP server, transaction rules for each game, the passkey wallet, and Suifrens rendering and animation.

## Creating or updating a skill

### Directory structure

```text
skills/
  {skill-name}/
    SKILL.md
    evals/evals.json
    scripts/
    references/
    lib/
```

- `skills/{skill-name}/` uses kebab-case and must match the `name` in frontmatter.
- `SKILL.md` is required and must use that exact uppercase filename.
- `evals/evals.json` is required: `pnpm run validate` fails without it. See [Evals](#evals).
- Add a new skill to the `skill` options of `.github/workflows/eval.yaml`, which the manual eval run shows as a dropdown. `pnpm run validate` fails until the options match `skills/`.
- `scripts/`, `references/`, and `lib/` are optional. Add them only when they directly support the skill.

### SKILL.md format

```md
---
name: { skill-name }
description: Use when {specific Sugar task, product surface, or trigger}. Use this whenever {situations where the skill helps}, even if the user does not name {the package or product}.
license: MIT
metadata:
  author: sugar
  short-description: { Short imperative phrase }
  tags:
    - sugar
    - { topic }
---

# {Skill Title}

{Concise instructions for the agent.}
```

The `description` should name the task that calls for the skill, such as SDK setup, standard game transactions, a specific PvP game flow, event parsing, NFT V1, SweetHouse, referrals, MCP server operation, or Suifrens rendering and animation.

- The `description` is the only part an agent reads before it decides to load the skill. Put every trigger there, not in the body. Agents tend to skip skills they would benefit from, so end it with the "Use this whenever ..., even if ..." sentence.
- Start `tags` with `sugar`, then add the topics of the skill.

### Writing

- Write instructions in the imperative, and give the reason behind a rule instead of stressing it with `MUST`, `NEVER` or capitals. An agent that knows why a rule exists applies it to cases the skill does not list.
- Show the shortest working code for each task, with the public imports.
- Each skill must work when it is the only one installed: users can install a single skill. Repeat the rules and code its task needs instead of sending the agent to another skill. Link other skills only to hand off a different task.
- End with `## Gotchas` and `## Implementation checklist`. When a skill has several references, list them in `## Routing` with the task each one covers.

### Sugar skill boundaries

- Use `installation` for base `@sugarcasino/sdk` setup, client extension wiring, config, serialization, and public exports.
- Use `event-parsing` for Sugar event decoding, `BetResultEvent.game_details`, generated BCS event helpers, and raw Move float or i64 conversion.
- Use `create-standard-games` for standard single-player game transactions: `coinflip`, `keno`, `limbo`, `plinko`, `range`, `soccer`, and `wheel`. It also covers play sessions in `references/play-sessions.md`.
- Use `create-pvp-games` for PvP game flows. Read the specification for the selected game. It currently includes `references/pvp-coinflip.md` for create, join, cancel, lobby listing, and object/event parsing. Add another specification when a new PvP game is supported.
- Use `sugar-nft` for application-side NFT V1 ownership, catalog lookups, and mint transaction building using SDK-resolved package/object ids, BCS helpers, and `client.sugar.tx.nftV1.mint`.
- Use `sweethouse` for public pool deposits, redeem requests, and delayed self-claims.
- Use `referrals` for SDK partner attribution and referral reward claims.
- Use `sugar-mcp` for installing, configuring, operating, or troubleshooting the `@sugarcasino/mcp` server, bundled MCP App, or its Codex, Claude Code, Cursor, and Antigravity plugin bundle.
- Use `passkey-wallet` for adding `@sugarcasino/passkey-wallet` to a Sui dApp: registration with dApp Kit, creating a wallet or connecting an existing passkey, prompts, the relying party ID and passkey errors. It is generic and does not depend on `@sugarcasino/sdk`.
- Use `suifrens-display` for character rendering, accessories, kits, gestures, SVG exports and the Fastify SVG/PNG example.
- Use `suifrens-animation` for playback, custom sequences, battle sprites and duel scripts. Keep presentation separate from on-chain outcomes.
- Keep SDK and MCP guidance separate. MCP skills should describe tool usage, the read-only, build, dry-run and execute modes, and which wallet signs in execute mode. SDK skills should describe application code that imports `@sugarcasino/sdk`.

### Context efficiency

- Keep each `SKILL.md` concise and under 500 lines.
- Move detailed reference material to directly linked files under `references/`, and say in `SKILL.md` when to read each one. Give a reference over 300 lines a table of contents.
- Prefer public Sugar imports: `@sugarcasino/sdk`, `@sugarcasino/sdk/games`, and `@sugarcasino/sdk/utils`.
- Include SDK internals only when they help explain how to use a public API.
- Do not add README files inside individual skills.

### Evals

Each skill has `evals/evals.json` with realistic prompts and checks that its guidance leads to correct code:

```json
{
	"skill_name": "{skill-name}",
	"source_constraint": "{Which public surface the expected outputs rely on}",
	"evals": [
		{
			"id": 1,
			"prompt": "{A request a developer would actually type}",
			"expected_output": "{What a correct answer does}",
			"sources": ["https://github.com/SugarCasino/agent-skills/tree/main/skills/{skill-name}"],
			"assertions": ["{An objectively verifiable check}"]
		}
	]
}
```

- Cover the main task of the skill and its most common mistakes. `source_constraint`, `expected_output` and `sources` are optional, but `prompt` and `assertions` are required.
- Write each assertion so it can be checked against the answer alone, such as "Uses `passkeyWalletInitializer()` in `walletInitializers`".
- Update the evals when the skill's API, defaults or recommended flow changes, including prompts whose premise describes the old behavior, then run `pnpm run validate`.

### Script requirements

If a skill needs scripts:

- Bash scripts use `#!/bin/bash` and `set -e`.
- Node scripts use `#!/usr/bin/env node` and `.mjs`.
- Write status messages to stderr and machine-readable output to stdout.
- Clean up temporary files with traps when scripts create them.
- Reference scripts by relative path, such as `node scripts/{script}.mjs`.

## End-user installation

Skills target the current published Sugar packages. Use the `beta` dist-tag while it is the supported channel and switch to `latest` when stable releases become the supported channel. Describe current behavior directly and keep version pins out of skill guidance.

Document installation through skills.sh-compatible commands:

Browse available skills:

```bash
npx skills list SugarCasino/agent-skills --list
```

Install a specific skill:

```bash
npx skills add SugarCasino/agent-skills --skill sugar-mcp
```

Install all skills:

```bash
npx skills add SugarCasino/agent-skills
```

For manual installs, copy a skill folder into the target agent's native skills directory.
