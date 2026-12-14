import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, inline, wordCount, titleOf } from '../src/parse.ts';

test('blank lines split paragraphs, single newlines join', () => {
  assert.deepEqual(parse('a\nb\n\nc'), [
    { t: 'p', x: 'a b' },
    { t: 'p', x: 'c' },
  ]);
});
test('heading starts a section, trailing lines become a paragraph', () => {
  assert.deepEqual(parse('# Title\nbody'), [
    { t: 'h', x: 'Title' },
    { t: 'p', x: 'body' },
  ]);
});
test('--- *** ___ are long pauses', () => {
  assert.deepEqual(parse('a\n\n---\n\nb\n\n***\n\n___'), [
    { t: 'p', x: 'a' }, { t: 'hr' }, { t: 'p', x: 'b' }, { t: 'hr' }, { t: 'hr' },
  ]);
});
test('lists and quotes reduce to plain text, CRLF handled', () => {
  assert.deepEqual(parse('- one\r\n2. two\r\n> three'), [{ t: 'p', x: 'one two three' }]);
});
test('inline: bold anchors kept, links and code flattened, HTML escaped', () => {
  assert.equal(inline('**a** __b__ [c](http://x) `d` <i>'), '<strong>a</strong> <strong>b</strong> c d &lt;i&gt;');
});
test('word count ignores markdown symbols', () => {
  assert.equal(wordCount('# Hi **there** - you'), 3);
});
test('title from first heading or line', () => {
  assert.equal(titleOf('\n# Mon intro\n\ntext', 'x'), 'Mon intro');
  assert.equal(titleOf('', 'Sans titre'), 'Sans titre');
});
