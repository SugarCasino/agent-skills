import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
	findStableFailures,
	findUnstableEvals,
	formatStepSummary,
	readSkillDescription,
} from './lib/utils.mjs';

const RUNS = [
	{ skill: 'a', eval_id: 'stable', rep: 0, status: 'PASS', passed: 2, total: 2 },
	{ skill: 'a', eval_id: 'stable', rep: 1, status: 'PASS', passed: 2, total: 2 },
	{ skill: 'a', eval_id: 'flaky', rep: 1, status: 'FAIL', passed: 1, total: 2 },
	{ skill: 'a', eval_id: 'flaky', rep: 0, status: 'PASS', passed: 2, total: 2 },
	{ skill: 'b', eval_id: 'broken', rep: 0, status: 'FAIL', passed: 0, total: 2 },
	{ skill: 'b', eval_id: 'broken', rep: 1, status: 'ERROR' },
];

test('readSkillDescription reads plain and quoted frontmatter descriptions', (t) => {
	const dir = mkdtempSync(path.join(tmpdir(), 'skill-'));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const plain = path.join(dir, 'plain.md');
	const quoted = path.join(dir, 'quoted.md');
	writeFileSync(plain, '---\nname: a\ndescription: Use when: building A.\n---\n');
	writeFileSync(quoted, '---\nname: b\ndescription: "Use when building B."\n---\n');

	assert.equal(readSkillDescription(plain), 'Use when: building A.');
	assert.equal(readSkillDescription(quoted), 'Use when building B.');
});

test('findUnstableEvals lists evals whose reps disagree and ignores errors', () => {
	const results = [
		{ skill: 'a', eval_id: 'stable', status: 'PASS' },
		{ skill: 'a', eval_id: 'stable', status: 'PASS' },
		{ skill: 'a', eval_id: 'flaky', status: 'PASS' },
		{ skill: 'a', eval_id: 'flaky', status: 'FAIL' },
		{ skill: 'b', eval_id: 'errored', status: 'FAIL' },
		{ skill: 'b', eval_id: 'errored', status: 'ERROR' },
	];

	assert.deepEqual(findUnstableEvals(results), ['a/flaky']);
});

test('findStableFailures lists evals that never passed and ignores errors', () => {
	assert.deepEqual(findStableFailures(RUNS), ['b/broken']);
});

test('formatStepSummary puts totals first and marks unstable and stable failures', () => {
	const summary = formatStepSummary({
		results: RUNS,
		totals: { pass: 9, fail: 3, error: 1 },
		unstable: ['a/flaky'],
		stableFailures: ['b/broken'],
	});
	const lines = summary.split('\n');

	assert.equal(lines[2], '**Total: 9 passed, 3 failed, 1 errors across 6 eval runs**');
	assert.ok(summary.includes('❌ Failed in every rep: b/broken'));
	assert.ok(summary.includes('🟠 Unstable across reps: a/flaky'));
	const failed = summary.slice(summary.indexOf('### Failed runs'), summary.indexOf('<details>'));
	assert.deepEqual(
		failed.split('\n').filter((l) => l.startsWith('| a') || l.startsWith('| b')),
		[
			'| a | flaky | 2 | 🟠 FAIL | 1 | 2 |',
			'| b | broken | 1 | ❌ FAIL | 0 | 2 |',
			'| b | broken | 2 | ⛔ ERROR | - | - |',
		],
	);
});
