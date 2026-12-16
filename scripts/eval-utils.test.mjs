import assert from 'node:assert/strict';
import test from 'node:test';
import { findUnstableEvals } from './lib/utils.mjs';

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
