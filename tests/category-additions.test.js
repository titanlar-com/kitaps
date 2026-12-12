import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const additions = read('../data/category-additions.json');
const catalog = read('../src/catalog.json');
const byId = new Map(catalog.books.map(book => [book.id, book]));
const known = new Set(catalog.categories.map(item => item.id));

test('every category addition names a catalogue book, a known category and a reason', () => {
  assert.ok(additions.books.length > 0);
  for (const item of additions.books) {
    assert.ok(byId.has(item.id), item.id);
    assert.ok(item.categories.length > 0, item.id);
    for (const id of item.categories) assert.ok(known.has(id), `${item.id}: ${id}`);
    assert.ok(item.reason.trim().length > 20, item.id);
    assert.doesNotMatch(item.reason, /;/, `${item.id}: no semicolons in Turkish prose`);
  }
  assert.equal(new Set(additions.books.map(item => item.id)).size, additions.books.length);
});

test('the catalogue carries each added category, so the learning goal sees these books', () => {
  for (const item of additions.books) {
    for (const id of item.categories) assert.ok(byId.get(item.id).categories.includes(id), `${item.id}: ${id}`);
  }
  assert.ok(byId.get('balancedscorecard').categories.includes('strategy'));
  assert.ok(byId.get('first90days').categories.includes('management'));
});
