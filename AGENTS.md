# AGENTS.md

## Repository overview

This repository contains skills for coding agents building with Sugar on Sui. The skills cover SDK integration, running the MCP server, transaction rules for each game, the passkey wallet, and Suifrens rendering and animation.

## Creating or updating a skill

### Directory structure

```text
skills/
  {skill-name}/
    SKILL.md
    scripts/
    references/
    lib/
```

- `skills/{skill-name}/` uses kebab-case and must match the `name` in frontmatter.
- `SKILL.md` is required and must use that exact uppercase filename.
- `scripts/`, `references/`, and `lib/` are optional. Add them only when they directly support the skill.

### SKILL.md format

```md
---
name: { skill-name }
description: Use when {specific Sugar task, product surface, or trigger}.
---

# {Skill Title}

{Concise instructions for the agent.}
```

The `description` should name the task that calls for the skill, such as SDK setup, standard game transactions, a specific PvP game flow, event parsing, NFT V1, SweetHouse, referrals, MCP server operation, or Suifrens rendering and animation.

### Sugar skill boundaries

- Use `installation` for base `@sugarcasino/sdk` setup, client extension wiring, config, serialization, and public exports.
- Use `event-parsing` for Sugar event decoding, `BetResultEvent.game_details`, generated BCS event helpers, and raw Move float or i64 conversion.
- Use `create-standard-games` for standard single-player game transactions: `coinflip`, `keno`, `limbo`, `plinko`, `range`, `soccer`, and `wheel`.
- Use `create-pvp-games` for PvP game flows. Read the specification for the selected game. It currently includes `references/pvp-coinflip.md` for create, join, cancel, lobby listing, and object/event parsing. Add another specification when a new PvP game is supported.
- Use `sugar-nft` for application-side NFT V1 ownership, catalog lookups, and mint transaction building using SDK-resolved package/object ids, BCS helpers, and `client.sugar.tx.nftV1.mint`.
- Use `sweethouse` for public pool deposits, redeem requests, and delayed self-claims.
- Use `referrals` for SDK partner attribution and referral reward claims.
- Use `sugar-mcp` for installing, configuring, operating, or troubleshooting the `@sugarcasino/mcp` server, bundled MCP App, or its Codex, Claude Code, Cursor, and Antigravity plugin bundle.
- Use `passkey-wallet` for adding `@sugarcasino/passkey-wallet` to a Sui dApp: registration with dApp Kit, creating a wallet or connecting an existing passkey, sessions, prompts, the relying party ID and passkey errors. It is generic and does not depend on `@sugarcasino/sdk`.
- Use `suifrens-display` for character rendering, accessories, kits, gestures, SVG exports and the Fastify SVG/PNG example.
- Use `suifrens-animation` for playback, custom sequences, battle sprites and duel scripts. Keep presentation separate from on-chain outcomes.
- Keep SDK and MCP guidance separate. MCP skills should describe tool usage, the read-only, build, dry-run and execute modes, and which wallet signs in execute mode. SDK skills should describe application code that imports `@sugarcasino/sdk`.

### Context efficiency

- Keep each `SKILL.md` concise and under 500 lines.
- Move detailed reference material to directly linked files under `references/`.
- Prefer public Sugar imports: `@sugarcasino/sdk`, `@sugarcasino/sdk/games`, and `@sugarcasino/sdk/utils`.
- Include SDK internals only when they help explain how to use a public API.
- Do not add README files inside individual skills.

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
