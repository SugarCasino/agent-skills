#!/usr/bin/env node

/**
 * Skill Eval Runner
 *
 * Discovers evals from each skill's evals/evals.json, sends the prompt
 * to Claude with the skill's reference files as context, then uses an
 * LLM-as-judge call to grade the response against the eval's assertions.
 *
 * Usage:
 *   pnpm run eval
 *   pnpm run eval:changed
 *   pnpm run eval -- --skill installation
 *   pnpm run eval -- --judge-model claude-haiku-5-5
 *   pnpm run eval -- --concurrency 5
 *   pnpm run eval -- --timeout 60000
 *
 * Environment:
 *   ANTHROPIC_API_KEY   required
 *   EVAL_MODEL          model for generating responses (default: claude-opus-5-5)
 *   JUDGE_MODEL         model for grading responses    (default: claude-haiku-5-5)
 */
import { writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import {
	discoverEvalFiles,
	getExpectations,
	getFlag,
	hasFlag,
	loadSkillContext,
	parseEvals,
	ROOT,
	Semaphore,
	withTimeout,
} from './lib/utils.mjs';

const args = process.argv.slice(2);
const skillFlag = getFlag(args, 'skill');
const evalModelFlag = getFlag(args, 'model');
const judgeModelFlag = getFlag(args, 'judge-model');
const concurrencyFlag = getFlag(args, 'concurrency');
const timeoutFlag = getFlag(args, 'timeout');
const changedOnly = hasFlag(args, 'changed-only');

const DEFAULT_EVAL_MODEL = 'claude-opus-5-5';
const DEFAULT_JUDGE_MODEL = 'claude-haiku-5-5';
const EVAL_MODEL = evalModelFlag ?? process.env.EVAL_MODEL ?? DEFAULT_EVAL_MODEL;
const JUDGE_MODEL = judgeModelFlag ?? process.env.JUDGE_MODEL ?? DEFAULT_JUDGE_MODEL;
// Thinking counts toward max_tokens on claude-opus-5-5.
const MAX_TOKENS_RESPONSE = 16000;
const MAX_TOKENS_JUDGE = 8192;
const CONCURRENCY = parseInt(concurrencyFlag ?? '3', 10);
const EVAL_TIMEOUT = parseInt(timeoutFlag ?? '120000', 10);
const JUDGE_SCHEMA = {
	type: 'object',
	properties: {
		grades: {
			type: 'array',
			items: {
				type: 'object',
				properties: {
					index: { type: 'integer' },
					expectation: { type: 'string' },
					pass: { type: 'boolean' },
					reason: { type: 'string' },
				},
				required: ['index', 'expectation', 'pass', 'reason'],
				additionalProperties: false,
			},
		},
	},
	required: ['grades'],
	additionalProperties: false,
};

const client = new Anthropic();

function contentText(message) {
	if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
		throw new Error(`Model stopped with stop_reason ${message.stop_reason}`);
	}
	return message.content
		.filter((block) => block.type === 'text')
		.map((block) => block.text)
		.join('\n');
}

async function generateResponse(skillContext, prompt) {
	const response = await client.messages.create({
		model: EVAL_MODEL,
		max_tokens: MAX_TOKENS_RESPONSE,
		system: `You are an expert Sugar developer assistant for Sui applications.

Answer as if you are helping an engineer integrate Sugar. Ground your response in the provided skill reference and keep the SDK and MCP surfaces separate:
- For application code, prefer public @sugarcasino/sdk imports, client.sugar extension APIs, SDK transaction builders, SDK BCS helpers, and documented SDK utilities.
- For MCP tasks, use the @sugarcasino/mcp tool names, modes, wallet boundaries, and signing behavior described by the skill.
- For Suifrens rendering and animation, use public display-system imports and props for character rendering, accessories, playback and duels. Character rendering does not require SDK transaction setup.
- Do not invent Sugar APIs, Move targets, package ids, object ids, coin-selection code, or unsupported tools.
- Preserve exact field names and game-specific routing from the skill, especially for standard games, PvP coinflip, referrals, NFT V1, and MCP transaction modes.

Use the following skill reference to answer the user's question.

${skillContext}`,
		messages: [{ role: 'user', content: prompt }],
	});

	return contentText(response);
}

async function judgeResponse(prompt, response, expectations, expectedOutput) {
	const judgePrompt = `You are a strict eval grader for Sugar developer documentation skills.

Given a user prompt, a model response, an expected output description, and a list of specific expectations, determine whether the response satisfies each expectation.

Be strict: the expectation must be clearly and explicitly satisfied in the response, not merely implied or partially addressed.

<user_prompt>
${prompt}
</user_prompt>

<model_response>
${response}
</model_response>

<expected_output>
${expectedOutput}
</expected_output>

<expectations>
${expectations.map((e, i) => `${i + 1}. ${e}`).join('\n')}
</expectations>

Grade every expectation: give its 1-based index, its text, whether it passes, and a brief reason.`;

	const result = await client.messages.create({
		model: JUDGE_MODEL,
		max_tokens: MAX_TOKENS_JUDGE,
		output_config: { effort: 'low', format: { type: 'json_schema', schema: JUDGE_SCHEMA } },
		messages: [{ role: 'user', content: judgePrompt }],
	});

	return JSON.parse(contentText(result)).grades;
}

const evalSemaphore = new Semaphore(CONCURRENCY);

async function runSkillEvals(evalFile) {
	const skillDir = basename(resolve(dirname(evalFile), '..'));
	const evals = parseEvals(evalFile);
	const skillContext = loadSkillContext(evalFile);

	const results = await Promise.all(
		evals.map(async (ev, i) => {
			const evalId = ev.id ?? `${skillDir}-${i + 1}`;

			await evalSemaphore.acquire();
			try {
				const work = async () => {
					const expectations = getExpectations(ev);
					const response = await generateResponse(skillContext, ev.prompt);
					const grades = await judgeResponse(
						ev.prompt,
						response,
						expectations,
						ev.expected_output ?? '',
					);
					return { response, grades };
				};

				const { response, grades } = await withTimeout(work(), EVAL_TIMEOUT, evalId);
				const passed = grades.filter((g) => g.pass).length;
				const failed = grades.filter((g) => !g.pass).length;
				const status = failed === 0 ? 'PASS' : 'FAIL';

				return {
					result: {
						skill: skillDir,
						eval_id: evalId,
						status,
						passed,
						total: grades.length,
						grades,
						response_excerpt: response.slice(0, 200),
					},
					passed,
					failed,
				};
			} catch (err) {
				return {
					result: {
						skill: skillDir,
						eval_id: evalId,
						status: 'ERROR',
						error: err.message.slice(0, 200),
					},
					passed: 0,
					failed: 1,
				};
			} finally {
				evalSemaphore.release();
			}
		}),
	);

	console.log(`\n-- ${skillDir} (${evals.length} evals) --`);
	for (const { result } of results) {
		if (result.status === 'ERROR') {
			console.log(`  ${result.eval_id} ... ERROR: ${result.error}`);
		} else {
			console.log(
				`  ${result.eval_id} ... ${result.status} (${result.passed}/${result.total} expectations)`,
			);
			if (result.status === 'FAIL') {
				for (const g of result.grades.filter((grade) => !grade.pass)) {
					console.log(`    x ${g.expectation}`);
					console.log(`      -> ${g.reason}`);
				}
			}
		}
	}

	return results;
}

async function main() {
	const evalFiles = discoverEvalFiles('evals.json', {
		skillFilter: skillFlag,
		changedOnly,
	});

	if (evalFiles.length === 0) {
		console.log('No eval files to run.');
		process.exit(0);
	}

	console.log('\nEval runner configuration:');
	console.log(`  Response model : ${EVAL_MODEL}`);
	console.log(`  Judge model    : ${JUDGE_MODEL}`);
	console.log(`  Concurrency    : ${CONCURRENCY} evals in parallel`);
	console.log(`  Eval timeout   : ${EVAL_TIMEOUT}ms`);
	console.log(`  Eval files     : ${evalFiles.length}\n`);

	const allSkillResults = await Promise.all(evalFiles.map(runSkillEvals));

	const allResults = [];
	let totalPass = 0;
	let totalFail = 0;
	let totalError = 0;
	let totalEvals = 0;

	for (const skillResults of allSkillResults) {
		for (const { result, passed, failed } of skillResults) {
			allResults.push(result);
			totalPass += passed;
			if (result.status === 'ERROR') {
				totalError += 1;
			} else {
				totalFail += failed;
			}
			totalEvals++;
		}
	}

	console.log(`\n${'='.repeat(60)}`);
	console.log(
		`RESULTS: ${totalEvals} evals, ${totalPass} expectations passed, ${totalFail} failed, ${totalError} errors`,
	);
	console.log(`${'='.repeat(60)}\n`);

	const outPath = join(ROOT, 'scripts', 'eval-results.json');
	writeFileSync(outPath, JSON.stringify(allResults, null, 2));
	console.log(`Full results written to ${outPath}`);

	if (process.env.GITHUB_STEP_SUMMARY) {
		const summary = [
			'## Skill Eval Results\n',
			'| Skill | Eval | Status | Passed | Total |',
			'|-------|------|--------|--------|-------|',
			...allResults.map(
				(r) =>
					`| ${r.skill} | ${r.eval_id} | ${r.status} | ${r.passed ?? '-'} | ${r.total ?? '-'} |`,
			),
			'',
			`**Total: ${totalPass} passed, ${totalFail} failed, ${totalError} errors across ${totalEvals} evals**`,
		].join('\n');

		writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary, { flag: 'a' });
	}

	process.exit(totalFail + totalError > 0 ? 1 : 0);
}

main().catch((err) => {
	console.error('Fatal error:', err);
	process.exit(1);
});
