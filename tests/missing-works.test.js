import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const review = read('../data/missing-works.json');
const catalog = read('../src/catalog.json');
const selection = read('../data/selection-sources.json');
const members = catalog.books.filter(book => book.collectionIds.includes(review.id));
const focus = catalog.learningFocus.categories;
const goal = new Set(Object.keys(focus).filter(id => focus[id] === 1));

test('the missing works collection adds all 71 researched works to the catalogue', () => {
  assert.equal(review.books.length, 71);
  assert.equal(members.length, 71);
  assert.equal(new Set(review.books.map(item => item.key)).size, 71);
});

test('every missing work has a Turkish reason and purpose without semicolons', () => {
  for (const item of review.books) {
    for (const field of ['reason', 'purpose']) {
      assert.ok(item[field].trim().length > 30, `${item.key}: ${field}`);
      assert.doesNotMatch(item[field], /[;—]/, `${item.key}: ${field}`);
    }
    assert.match(item.purpose, /için okuyun\./, item.key);
  }
});

test('a Turkish edition is shown only with two different sites behind it', () => {
  const host = url => new URL(url).hostname.replace(/^www\./, '');
  const shown = review.books.filter(entry => entry.edition);
  for (const item of shown) {
    assert.notEqual(host(item.edition.sourceUrl), host(item.edition.secondSourceUrl), item.key);
    assert.ok(item.edition.note.length > 20, item.key);
  }
  assert.ok(shown.length >= 25);
});

test('the list is the owner’s gap review, not an independent recommendation', () => {
  assert.ok(selection.notSelections[review.id]);
});

test('strategy and management groups come first and communication follows', () => {
  const order = review.groups.map(group => group.id);
  assert.deepEqual(order.slice(0, 2), ['strateji', 'kurumsal']);
  assert.equal(order.at(-1), 'iletisim');
  assert.ok(members.filter(book => book.categories.some(id => goal.has(id))).length >= 50);
});

test('every link of the collection points at a catalogue book', () => {
  assert.ok(review.links.length >= 20);
  const ids = new Set(catalog.books.map(book => book.id));
  const keys = new Set(review.books.map(item => item.key));
  for (const link of review.links) {
    const refs = link.type === 'companion' ? link.books : [link.first, link.then];
    for (const ref of refs) assert.ok(keys.has(ref) || ids.has(ref), ref);
  }
});
