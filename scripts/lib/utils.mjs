/**
 * Shared utilities for skill eval runners.
 */

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { globSync } from 'glob';

export const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');
export const SKILLS_ROOT = join(ROOT, 'skills');

const envPath = join(ROOT, '.env');
if (existsSync(envPath)) {
	for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) {
			continue;
		}
		const eq = trimmed.indexOf('=');
		if (eq === -1) {
			continue;
		}
		const key = trimmed.slice(0, eq).trim();
		const val = trimmed
			.slice(eq + 1)
			.trim()
			.replace(/^["']|["']$/g, '');
		if (!process.env[key]) {
			process.env[key] = val;
		}
	}
}

export function getFlag(args, name) {
	const prefixed = args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
	if (prefixed) {
		return prefixed;
	}
	const idx = args.indexOf(`--${name}`);
	return idx !== -1 ? args[idx + 1] : null;
}

export function hasFlag(args, name) {
	return args.includes(`--${name}`);
}

export class Semaphore {
	constructor(max) {
		this._max = max;
		this._active = 0;
		this._queue = [];
	}

	async acquire() {
		if (this._active < this._max) {
			this._active++;
			return;
		}
		await new Promise((resolvePromise) => this._queue.push(resolvePromise));
	}

	release() {
		this._active--;
		if (this._queue.length > 0) {
			this._active++;
			this._queue.shift()();
		}
	}
}

export function withTimeout(promise, ms, label) {
	return Promise.race([
		promise,
		new Promise((_, reject) =>
			setTimeout(() => reject(new Error(`Eval timed out after ${ms}ms: ${label}`)), ms),
		),
	]);
}

function skillNameFromPath(filePath) {
	const rel = relative(SKILLS_ROOT, filePath);
	return rel.split('/')[0];
}

export function discoverEvalFiles(filename = 'evals.json', { skillFilter, changedOnly } = {}) {
	const pattern = join(SKILLS_ROOT, `*/evals/${filename}`);
	let files = globSync(pattern, { ignore: ['**/node_modules/**'] });

	if (skillFilter) {
		files = files.filter((f) => skillNameFromPath(f) === skillFilter);
		if (files.length === 0) {
			console.error(`No evals found for skill: ${skillFilter}`);
			process.exit(1);
		}
	}

	if (changedOnly) {
		try {
			const diff = execSync('git diff --name-only origin/main...HEAD', {
				cwd: ROOT,
				encoding: 'utf-8',
			});
			const changedSkills = new Set(
				diff
					.split('\n')
					.filter((f) => f.startsWith('skills/'))
					.map((f) => f.split('/')[1])
					.filter(Boolean),
			);
			files = files.filter((f) => changedSkills.has(skillNameFromPath(f)));
		} catch {
			console.warn('Could not determine changed files, running all evals');
		}
	}

	return files;
}

export function loadSkillContext(evalFilePath) {
	const skillDir = resolve(dirname(evalFilePath), '..');
	const skillName = basename(skillDir);
	const mdFiles = globSync(join(skillDir, '**/*.md'), {
		ignore: ['**/node_modules/**', '**/evals/**'],
	});

	const parts = [];
	const skillMd = mdFiles.find((f) => basename(f) === 'SKILL.md');
	if (skillMd) {
		parts.push(`# ${skillName} - SKILL.md\n\n${readFileSync(skillMd, 'utf-8')}`);
	}

	for (const f of mdFiles.sort()) {
		if (basename(f) === 'SKILL.md') {
			continue;
		}
		const rel = relative(skillDir, f);
		parts.push(`# ${skillName} - ${rel}\n\n${readFileSync(f, 'utf-8')}`);
	}

	return parts.join('\n\n---\n\n');
}

export function parseEvals(filePath) {
	const raw = JSON.parse(readFileSync(filePath, 'utf-8'));
	if (Array.isArray(raw)) {
		return raw;
	}
	if (raw.evals && Array.isArray(raw.evals)) {
		return raw.evals;
	}
	throw new Error(`Unexpected eval format in ${filePath}`);
}

export function getExpectations(ev) {
	const expectations = ev.expectations ?? ev.assertions;
	if (!Array.isArray(expectations) || expectations.length === 0) {
		throw new Error(`Eval ${ev.id ?? '<unknown>'} must define expectations or assertions`);
	}
	return expectations;
}

/** Reads the one-line `description:` from a SKILL.md frontmatter, without surrounding quotes. */
export function readSkillDescription(skillFile) {
	const line = readFileSync(skillFile, 'utf-8')
		.split('\n')
		.find((l) => l.startsWith('description:'));
	if (!line) {
		throw new Error(`${skillFile} has no description line`);
	}
	return line
		.slice('description:'.length)
		.trim()
		.replace(/^(['"])(.*)\1$/, '$2');
}

/** Returns `skill/eval_id` keys that were graded and never passed: they fail in every rep. */
export function findStableFailures(results) {
	const passedAny = new Map();
	for (const result of results) {
		if (result.status === 'ERROR') {
			continue;
		}
		const key = `${result.skill}/${result.eval_id}`;
		passedAny.set(key, passedAny.get(key) === true || result.status === 'PASS');
	}
	return [...passedAny]
		.filter(([, passed]) => !passed)
		.map(([key]) => key)
		.sort();
}

/**
 * Builds the GitHub step summary: totals first, then failed runs, then every run in a
 * collapsed table. Markdown tables cannot be sorted on GitHub, so rows come pre-sorted.
 */
export function formatStepSummary({ results, totals, unstable, stableFailures }) {
	const stable = new Set(stableFailures);
	const icon = (r) => {
		if (r.status === 'PASS') return '✅ PASS';
		if (r.status === 'ERROR') return '⛔ ERROR';
		return stable.has(`${r.skill}/${r.eval_id}`) ? '❌ FAIL' : '🟠 FAIL';
	};
	const row = (r) =>
		`| ${r.skill} | ${r.eval_id} | ${r.rep + 1} | ${icon(r)} | ${r.passed ?? '-'} | ${r.total ?? '-'} |`;
	const table = (rows) => [
		'| Skill | Eval | Rep | Status | Passed | Total |',
		'|-------|------|-----|--------|--------|-------|',
		...rows.map(row),
	];
	const sorted = [...results].sort(
		(a, b) => a.skill.localeCompare(b.skill) || a.eval_id.localeCompare(b.eval_id) || a.rep - b.rep,
	);
	const failed = sorted.filter((r) => r.status !== 'PASS');

	return [
		'## Skill Eval Results',
		'',
		`**Total: ${totals.pass} passed, ${totals.fail} failed, ${totals.error} errors across ${results.length} eval runs**`,
		'',
		stableFailures.length > 0
			? `❌ Failed in every rep: ${stableFailures.join(', ')}`
			: '✅ No eval failed in every rep',
		...(unstable.length > 0 ? ['', `🟠 Unstable across reps: ${unstable.join(', ')}`] : []),
		...(failed.length > 0 ? ['', '### Failed runs', '', ...table(failed)] : []),
		'',
		`<details><summary>All ${results.length} eval runs</summary>`,
		'',
		...table(sorted),
		'',
		'</details>',
		'',
	].join('\n');
}

/** Returns `skill/eval_id` keys whose graded reps did not all get the same status. */
export function findUnstableEvals(results) {
	const statuses = new Map();
	for (const result of results) {
		if (result.status === 'ERROR') {
			continue;
		}
		const key = `${result.skill}/${result.eval_id}`;
		if (!statuses.has(key)) {
			statuses.set(key, new Set());
		}
		statuses.get(key).add(result.status);
	}
	return [...statuses]
		.filter(([, seen]) => seen.size > 1)
		.map(([key]) => key)
		.sort();
}

export function writeGitHubSummary(content) {
	if (process.env.GITHUB_STEP_SUMMARY) {
		writeFileSync(process.env.GITHUB_STEP_SUMMARY, content, { flag: 'a' });
	}
}
