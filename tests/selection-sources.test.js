import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ReadingPriorityEngine } from '../src/ranking/ReadingPriorityEngine.ts';

// The consensus criterion counts independent recommending sources (ADR-001, v3). Which list is a
// section of another source, and which is no recommendation at all, is written in the data.
const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const catalog = read('../src/catalog.json');
const rules = read('../data/selection-sources.json');
const collection = id => catalog.collections.find(item => item.id === id);
const group = id => catalog.groups.find(item => item.id === id);
const ranked = Object.fromEntries(new ReadingPriorityEngine(catalog).rank().map(item => [item.bookId, item]));
const sources = id => Number(ranked[id].criteria.find(item => item.id === 'editorialConsensus').evidence.match(/^(\d+) bağımsız/)[1]);

test('every rule names a list that exists and says why', () => {
  for (const [id, reason] of Object.entries(rules.notSelections)) {
    assert.ok(collection(id), id);
    assert.ok(reason.trim(), id);
  }
  for (const [id, reason] of Object.entries(rules.notRecommendations)) {
    assert.ok(group(id), id);
    assert.ok(reason.trim(), id);
  }
  for (const [origin, reason] of Object.entries(rules.sameSource)) {
    assert.ok(catalog.collections.some(item => item.origin === origin), origin);
    assert.ok(reason.trim(), origin);
  }
});

test('the owner’s Kitaps sections are one source, and the shelf, desk and derived picks are none', () => {
  for (const item of catalog.collections.filter(entry => entry.origin === 'kitaps')) assert.equal(item.selectionSource, 'kitaps', item.id);
  for (const id of ['core', 'next', 'raf-fotograflari']) assert.equal(collection(id).countsAsSelection, false, id);
  for (const id of ['sedat-peker-videolari:video-2021', 'sedat-peker-videolari:video-2020', 'sedat-peker-videolari:sozlu']) assert.equal(group(id).recommendation, false, id);
  assert.notEqual(group('sedat-peker-videolari:tavsiye').recommendation, false, 'an open recommendation counts');
});

test('a book in several Kitaps sections counts the owner once', () => {
  const book = catalog.books.find(item => item.collectionIds.filter(id => id.startsWith('kitaps-')).length >= 2 && item.collectionIds.every(id => id.startsWith('kitaps-')));
  assert.ok(book, 'the catalogue has such a book');
  assert.equal(sources(book.id), 1, book.id);
});
