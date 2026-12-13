import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// The owner removes a book from the whole site with data/removed-books.json.
// On 13 December 2026 the owner asked for The Effective Executive (Etkin Yöneticilik) to go completely.
const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const removed = read('../data/removed-books.json');
const catalog = read('../src/catalog.json');
const ids = new Set(removed.books.map(item => item.id));

test('each removed book names the day and the reason', () => {
  assert.ok(ids.has('effectiveexecutive'));
  for (const item of removed.books) {
    assert.match(item.removedOn, /^\d{4}-\d{2}-\d{2}$/, item.id);
    assert.ok(item.reason?.trim(), item.id);
  }
});

test('a removed book is gone from the books, the lists and the counts', () => {
  for (const book of catalog.books) assert.ok(!ids.has(book.id), book.id);
  for (const [key, id] of Object.entries(catalog.mapping)) assert.ok(!ids.has(id), key);
  const members = new Map();
  for (const book of catalog.books) for (const id of book.collectionIds) members.set(id, (members.get(id) ?? 0) + 1);
  for (const collection of catalog.collections) assert.equal(collection.count, members.get(collection.id) ?? 0, collection.id);
});

test('no reading order, purpose or companion points to a removed book', () => {
  const guides = catalog.readingGuides;
  for (const id of ids) {
    assert.ok(!(id in guides.purposes), id);
    assert.ok(!(id in guides.overrides), id);
    assert.ok(!(id in guides.sources), id);
  }
  for (const [owner, override] of Object.entries(guides.overrides))
    for (const part of ['before', 'after', 'companions'])
      for (const item of override[part] ?? []) assert.ok(!ids.has(item.id), `${owner} ${part} ${item.id}`);
  for (const route of guides.routes) {
    for (const id of route.books) assert.ok(!ids.has(id), `${route.heading} ${id}`);
    for (const id of Object.keys(route.reasons ?? {})) assert.ok(!ids.has(id), `${route.heading} ${id}`);
  }
});

test('no note tells the reader to read Etkin Yöneticilik first', () => {
  assert.doesNotMatch(JSON.stringify(catalog), /Etkin Yöneticilik okunmalı/);
});
