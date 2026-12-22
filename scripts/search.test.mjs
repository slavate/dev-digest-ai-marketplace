import assert from 'node:assert/strict';
import { test } from 'node:test';
import { index, search } from '../site/src/search.js';

const item = (name, description, ...texts) =>
  ({ name, description, files: texts.map((text, position) => ({ path: `${position}.md`, text })) });
const items = index([
  item('zeta', 'Reviews the architecture of a system'),
  item('alpha', 'Something else', 'It helps to review an architecture.'),
  item('react', 'Refactor components', 'Main file', 'Look for prop drilling <b>here</b>.'),
  item('formatter', 'Formats React code'),
]);
const names = (query) => search(items, query).map(({ item }) => item.name);

test('ignores common words and ranks a description above other text', () => {
  assert.deepEqual(names('I need a skill for reviewing architecture'), ['zeta', 'alpha']);
});

test('ranks a name above a description', () => {
  assert.deepEqual(names('REACT!'), ['react', 'formatter']);
});

test('ranks more matching words first', () => {
  assert.deepEqual(names('react drilling'), ['react', 'formatter']);
  assert.deepEqual(names('formats react'), ['formatter', 'react']);
});

test('matches the start of a word and its other forms', () => {
  assert.deepEqual(names('arch'), ['zeta', 'alpha']);
  assert.deepEqual(names('refactoring'), ['react']);
  assert.deepEqual(names('hitecture'), []);
});

test('shows where a match in other text is', () => {
  const [{ snippet }] = search(items, 'drill');
  assert.deepEqual(snippet, { path: '1.md', before: 'Look for prop ', match: 'drilling', after: ' <b>here</b>.' });
  assert.equal(search(items, 'refactor')[0].snippet, undefined);
});

test('returns everything without a query and nothing for one that has no words', () => {
  assert.equal(names(' ').length, 4);
  assert.deepEqual(names('&#"'), []);
  assert.deepEqual(names('рефакторинг'), []);
});

test('searches for common words when there is nothing else', () => {
  assert.deepEqual(names('something'), ['alpha']);
});
