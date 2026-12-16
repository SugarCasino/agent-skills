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
 *   pnpm run eval -- --reps 2
 *   pnpm run eval -- --out results-sonnet.json --model claude-sonnet-5-5
 *   pnpm run eval -- --regrade scripts/eval-results.json --out regraded.json
 *
 * Environment:
 *   Anthropic credentials: ANTHROPIC_API_KEY, an `ant auth login` profile, or the
 *   identity federation variables set by CI (ANTHROPIC_FEDERATION_RULE_ID,
 *   ANTHROPIC_ORGANIZATION_ID, ANTHROPIC_IDENTITY_TOKEN_FILE)
 *   EVAL_MODEL          model for generating responses (default: claude-opus-5-5)
 *   JUDGE_MODEL         model for grading responses    (default: claude-sonnet-5-5)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import {
	discoverEvalFiles,
	findUnstableEvals,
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
const repsFlag = getFlag(args, 'reps');
const outFlag = getFlag(args, 'out');
const regradeFlag = getFlag(args, 'regrade');
const changedOnly = hasFlag(args, 'changed-only');

const DEFAULT_EVAL_MODEL = 'claude-opus-5-5';
const DEFAULT_JUDGE_MODEL = 'claude-sonnet-5-5';
const EVAL_MODEL = evalModelFlag ?? process.env.EVAL_MODEL ?? DEFAULT_EVAL_MODEL;
const JUDGE_MODEL = judgeModelFlag ?? process.env.JUDGE_MODEL ?? DEFAULT_JUDGE_MODEL;
const MAX_TOKENS_RESPONSE = 5120;
const MAX_TOKENS_JUDGE = 2048;
const CONCURRENCY = parseInt(concurrencyFlag ?? '3', 10);
const EVAL_TIMEOUT = parseInt(timeoutFlag ?? '120000', 10);
const REPS = parseInt(repsFlag ?? '1', 10);
const OUT_PATH = outFlag ? resolve(outFlag) : join(ROOT, 'scripts', 'eval-results.json');
// --regrade reuses the responses of an earlier results file and only calls the judge again.
const STORED_RESPONSES = regradeFlag
	? new Map(
			JSON.parse(readFileSync(regradeFlag, 'utf-8'))
				.filter((row) => typeof row.response === 'string')
				.map((row) => [`${row.skill}/${row.eval_id}/${row.rep ?? 0}`, row]),
		)
	: null;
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
		// Production agents load the skill without extra guidance, so the harness adds none.
		system: `Use the following skill reference to answer the user's question.

${skillContext}`,
		messages: [{ role: 'user', content: prompt }],
	});

	return { text: contentText(response), model: response.model, usage: response.usage };
}

async function judgeResponse(prompt, response, expectations, expectedOutput) {
	const judgePrompt = `You are a strict eval grader for Sugar developer documentation skills.

Given a user prompt, a model response, an expected output description, and a list of specific expectations, determine whether the response satisfies each expectation.

Grade the substance, not the wording: an expectation passes when the response clearly meets it, in any phrasing, including through the code it shows. It fails when the response contradicts it, leaves it out, or meets it only partly. Do not reward length.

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

	return {
		grades: JSON.parse(contentText(result)).grades,
		model: result.model,
		usage: result.usage,
	};
}

function storedResponse(skill, evalId, rep) {
	const row = STORED_RESPONSES.get(`${skill}/${evalId}/${rep}`);
	if (!row) {
		throw new Error(`No stored response for ${skill}/${evalId} rep ${rep + 1} in ${regradeFlag}`);
	}
	return { text: row.response, model: row.model, usage: row.usage };
}

const evalSemaphore = new Semaphore(CONCURRENCY);

async function runSkillEvals(evalFile) {
	const skillDir = basename(resolve(dirname(evalFile), '..'));
	const evals = parseEvals(evalFile);
	const skillContext = loadSkillContext(evalFile);

	const runs = evals.flatMap((ev, i) =>
		Array.from({ length: REPS }, (_, rep) => ({
			ev,
			evalId: ev.id ?? `${skillDir}-${i + 1}`,
			rep,
		})),
	);

	const results = await Promise.all(
		runs.map(async ({ ev, evalId, rep }) => {
			await evalSemaphore.acquire();
			try {
				const work = async () => {
					const expectations = getExpectations(ev);
					const response = STORED_RESPONSES
						? storedResponse(skillDir, evalId, rep)
						: await generateResponse(skillContext, ev.prompt);
					const judge = await judgeResponse(
						ev.prompt,
						response.text,
						expectations,
						ev.expected_output ?? '',
					);
					return { response, judge };
				};

				const { response, judge } = await withTimeout(work(), EVAL_TIMEOUT, evalId);
				const { grades } = judge;
				const passed = grades.filter((g) => g.pass).length;
				const failed = grades.filter((g) => !g.pass).length;
				const status = failed === 0 ? 'PASS' : 'FAIL';

				return {
					result: {
						skill: skillDir,
						eval_id: evalId,
						rep,
						status,
						passed,
						total: grades.length,
						grades,
						response: response.text,
						model: response.model,
						usage: response.usage,
						judge_model: judge.model,
						judge_usage: judge.usage,
					},
					passed,
					failed,
				};
			} catch (err) {
				return {
					result: {
						skill: skillDir,
						eval_id: evalId,
						rep,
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
		const label = REPS > 1 ? `${result.eval_id} [rep ${result.rep + 1}]` : result.eval_id;
		if (result.status === 'ERROR') {
			console.log(`  ${label} ... ERROR: ${result.error}`);
		} else {
			console.log(
				`  ${label} ... ${result.status} (${result.passed}/${result.total} expectations)`,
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
	if (!(REPS >= 1)) {
		console.error(`--reps must be a positive integer, got ${repsFlag}`);
		process.exit(1);
	}

	const evalFiles = discoverEvalFiles('evals.json', {
		skillFilter: skillFlag,
		changedOnly,
	});

	if (evalFiles.length === 0) {
		console.log('No eval files to run.');
		process.exit(0);
	}

	console.log('\nEval runner configuration:');
	console.log(`  Response model : ${STORED_RESPONSES ? `stored in ${regradeFlag}` : EVAL_MODEL}`);
	console.log(`  Judge model    : ${JUDGE_MODEL}`);
	console.log(`  Concurrency    : ${CONCURRENCY} evals in parallel`);
	console.log(`  Eval timeout   : ${EVAL_TIMEOUT}ms`);
	console.log(`  Reps per eval  : ${REPS}`);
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
		`RESULTS: ${totalEvals} eval runs, ${totalPass} expectations passed, ${totalFail} failed, ${totalError} errors`,
	);
	const unstable = findUnstableEvals(allResults);
	if (unstable.length > 0) {
		console.log(`Unstable across reps (${unstable.length}): ${unstable.join(', ')}`);
	}
	console.log(`${'='.repeat(60)}\n`);

	writeFileSync(OUT_PATH, JSON.stringify(allResults, null, 2));
	console.log(`Full results written to ${OUT_PATH}`);

	if (process.env.GITHUB_STEP_SUMMARY) {
		const summary = [
			'## Skill Eval Results\n',
			'| Skill | Eval | Rep | Status | Passed | Total |',
			'|-------|------|-----|--------|--------|-------|',
			...allResults.map(
				(r) =>
					`| ${r.skill} | ${r.eval_id} | ${r.rep + 1} | ${r.status} | ${r.passed ?? '-'} | ${r.total ?? '-'} |`,
			),
			'',
			`**Total: ${totalPass} passed, ${totalFail} failed, ${totalError} errors across ${totalEvals} eval runs**`,
			...(unstable.length > 0 ? ['', `Unstable across reps: ${unstable.join(', ')}`] : []),
		].join('\n');

		writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary, { flag: 'a' });
	}

	process.exit(totalFail + totalError > 0 ? 1 : 0);
}

main().catch((err) => {
	console.error('Fatal error:', err);
	process.exit(1);
});
