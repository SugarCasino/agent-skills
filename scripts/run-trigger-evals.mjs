#!/usr/bin/env node

/**
 * Skill Trigger Eval
 *
 * Checks that an agent picks the right skill from the descriptions alone, as an agent does
 * before it loads a skill. The model sees every skill's name and description as a load_skill
 * tool and a user prompt; the grade is whether it loads the expected skill, or none.
 *
 * Cases: every prompt in skills/{skill}/evals/evals.json (expected: that skill), plus
 * scripts/trigger-cases.json (prompts that name no product, prompts no skill covers, and the
 * eval prompts that another skill may also rightly load).
 *
 * Usage:
 *   pnpm run eval:trigger
 *   pnpm run eval:trigger -- --reps 2 --model claude-sonnet-5-6 --out trigger-results.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { globSync } from 'glob';
import {
	findUnstableEvals,
	getFlag,
	parseEvals,
	readSkillDescription,
	ROOT,
	Semaphore,
	SKILLS_ROOT,
	withTimeout,
} from './lib/utils.mjs';

const args = process.argv.slice(2);
const MODEL = getFlag(args, 'model') ?? process.env.EVAL_MODEL ?? 'claude-opus-5-6';
const REPS = parseInt(getFlag(args, 'reps') ?? '1', 10);
const CONCURRENCY = parseInt(getFlag(args, 'concurrency') ?? '6', 10);
const TIMEOUT = parseInt(getFlag(args, 'timeout') ?? '120000', 10);
const OUT_PATH = resolve(getFlag(args, 'out') ?? join(ROOT, 'scripts', 'trigger-results.json'));
const NONE = 'none';
const SYSTEM = `You are a coding agent. Skills are optional instruction packs: when one fits the user's request, load it with the load_skill tool before answering. When none fits, answer directly without loading one.`;

const client = new Anthropic();

function loadSkills() {
	return globSync(join(SKILLS_ROOT, '*/SKILL.md'))
		.sort()
		.map((file) => ({ name: file.split('/').at(-2), description: readSkillDescription(file) }));
}

function loadCases() {
	const fromEvals = globSync(join(SKILLS_ROOT, '*/evals/evals.json'))
		.sort()
		.flatMap((file) => {
			const skill = file.split('/').at(-3);
			return parseEvals(file).map((ev, i) => ({
				id: ev.id ?? `${skill}-${i + 1}`,
				prompt: ev.prompt,
				expected: skill,
				source: 'evals.json',
			}));
		});
	const { cases, also_accept: alsoAccept } = JSON.parse(
		readFileSync(join(ROOT, 'scripts', 'trigger-cases.json'), 'utf-8'),
	);
	// Some eval prompts check that a skill hands a topic to its owner, so loading the owner is right too.
	return [...fromEvals, ...cases.map((c) => ({ ...c, source: 'trigger-cases.json' }))].map((c) => ({
		...c,
		accepted: [c.expected, ...(alsoAccept[c.id] ?? [])],
	}));
}

function loadSkillTool(skills) {
	return {
		name: 'load_skill',
		description: `Load a skill's instructions before answering. Available skills:\n\n${skills
			.map((s) => `- ${s.name}: ${s.description}`)
			.join('\n')}`,
		input_schema: {
			type: 'object',
			properties: { name: { type: 'string', enum: skills.map((s) => s.name) } },
			required: ['name'],
			additionalProperties: false,
		},
		strict: true,
	};
}

async function chooseSkill(tool, prompt) {
	const response = await client.messages.create({
		model: MODEL,
		max_tokens: 4096,
		system: SYSTEM,
		tools: [tool],
		messages: [{ role: 'user', content: prompt }],
	});
	if (['refusal', 'max_tokens', 'schema_enforcement_failed'].includes(response.stop_reason)) {
		throw new Error(`Model stopped with stop_reason ${response.stop_reason}`);
	}
	const call = response.content.find((b) => b.type === 'tool_use' && b.name === 'load_skill');
	return { chosen: call ? call.input.name : NONE, model: response.model, usage: response.usage };
}

async function main() {
	if (!(REPS >= 1)) {
		console.error(`--reps must be a positive integer`);
		process.exit(1);
	}
	const tool = loadSkillTool(loadSkills());
	const cases = loadCases();
	const semaphore = new Semaphore(CONCURRENCY);
	console.log(`Trigger eval: ${cases.length} cases x ${REPS} reps on ${MODEL}\n`);

	const results = await Promise.all(
		cases.flatMap((c) =>
			Array.from({ length: REPS }, async (_, rep) => {
				await semaphore.acquire();
				try {
					const { chosen, model, usage } = await withTimeout(
						chooseSkill(tool, c.prompt),
						TIMEOUT,
						c.id,
					);
					const status = c.accepted.includes(chosen) ? 'PASS' : 'FAIL';
					return { skill: c.expected, eval_id: c.id, rep, status, chosen, ...c, model, usage };
				} catch (err) {
					return { skill: c.expected, eval_id: c.id, rep, status: 'ERROR', error: err.message };
				} finally {
					semaphore.release();
				}
			}),
		),
	);

	const graded = results.filter((r) => r.status !== 'ERROR');
	const passed = graded.filter((r) => r.status === 'PASS').length;
	for (const r of results.filter((x) => x.status !== 'PASS')) {
		console.log(
			r.status === 'ERROR'
				? `  ERROR ${r.eval_id} [rep ${r.rep + 1}]: ${r.error}`
				: `  FAIL  ${r.eval_id} [rep ${r.rep + 1}]: expected ${r.expected}, loaded ${r.chosen}`,
		);
	}
	const unstable = findUnstableEvals(results);
	console.log(
		`\nRESULTS: ${passed}/${graded.length} runs picked the expected skill, ${results.length - graded.length} errors`,
	);
	if (unstable.length > 0) {
		console.log(`Unstable across reps (${unstable.length}): ${unstable.join(', ')}`);
	}
	writeFileSync(OUT_PATH, JSON.stringify(results, null, 2));
	console.log(`Full results written to ${OUT_PATH}`);
	process.exit(passed === results.length ? 0 : 1);
}

main().catch((err) => {
	console.error('Fatal error:', err);
	process.exit(1);
});
