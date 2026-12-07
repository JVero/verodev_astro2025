import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingTime } from '../src/lib/reading-time.ts';

test('230 words is 1 minute', () => assert.equal(readingTime('w '.repeat(230)), 1));
test('691 words rounds up to 4', () => assert.equal(readingTime('w '.repeat(691)), 4));
test('empty text is 1 minute', () => assert.equal(readingTime(''), 1));
test('ignores import lines and JSX tags', () =>
  assert.equal(readingTime("import X from 'y';\n<X client:load />\n" + 'w '.repeat(460)), 2));
