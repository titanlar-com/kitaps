import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const source = read('data/reading-links.json');
const catalog = read('src/catalog.json');
const ids = new Set(catalog.books.map(book => book.id));
const host = url => new URL(url).hostname.replace(/^www\./, '');
const ends = link => (link.type === 'sequence' ? [link.first, link.then] : link.books);

test('every researched reading link joins two catalogue books and was checked twice', () => {
 assert.ok(source.links.length >= 40, `${source.links.length} links`);
 for (const link of source.links) {
  const [a, b] = ends(link);
  assert.ok(ids.has(a) && ids.has(b), `${a} ${b}`);
  assert.notEqual(a, b);
  const texts = link.type === 'sequence' ? [link.why, link.next] : [link.reason];
  assert.ok(['sequence', 'companion'].includes(link.type), link.type);
  for (const text of texts) {
   assert.ok(text && text.length > 30, `${a} ${b}`);
   // Plain Turkish: no semicolons, long dashes or arrows join ideas.
   assert.doesNotMatch(text, /[;—–→]/, `${a} ${b}`);
  }
  assert.ok(link.stage1.sources.length >= 1 && link.stage2.sources.length >= 1, `${a} ${b}`);
  for (const url of [...link.stage1.sources, ...link.stage2.sources]) assert.ok(host(url), url);
  assert.notEqual(link.stage1.reviewer, link.stage2.reviewer);
 }
});

test('no two researched links join the same pair, and no sequence runs both ways', () => {
 const pairs = new Set();
 const order = new Set();
 for (const link of source.links) {
  const key = [...ends(link)].sort().join('|');
  assert.ok(!pairs.has(key), key);
  pairs.add(key);
  if (link.type === 'sequence') order.add(`${link.first}>${link.then}`);
 }
 for (const step of order) {
  const [a, b] = step.split('>');
  assert.ok(!order.has(`${b}>${a}`), step);
 }
});

test('the book pages show every researched link on both books', () => {
 const overrides = catalog.readingGuides.overrides;
 for (const link of source.links) {
  if (link.type === 'sequence') {
   assert.ok(overrides[link.then].before.some(item => item.id === link.first), `${link.first} before ${link.then}`);
   assert.ok(overrides[link.first].after.some(item => item.id === link.then), `${link.then} after ${link.first}`);
  } else {
   const [a, b] = link.books;
   assert.ok(overrides[a].companions.some(item => item.id === b), `${a} with ${b}`);
   assert.ok(overrides[b].companions.some(item => item.id === a), `${b} with ${a}`);
  }
 }
});
