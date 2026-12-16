import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findUnstableEvals, readSkillDescription } from './lib/utils.mjs';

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
