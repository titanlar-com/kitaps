import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { translationStatus, displayTitle } from '../src/translation.js';

// The owner asked on 13 December 2026 for all of Robert Greene's books (data/robert-greene.json).
const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const review = read('../data/robert-greene.json');
const catalog = read('../src/catalog.json');
const selection = read('../data/selection-sources.json');
const byId = Object.fromEntries(catalog.books.map(book => [book.id, book]));
const resolve = key => catalog.mapping[`greene:${key}`];
const members = catalog.books.filter(book => book.collectionIds.includes(review.id));

test('the collection holds all eight of Greene’s books, the two the catalogue had among them', () => {
  assert.equal(review.books.length, 8);
  assert.equal(members.length, 8);
  for (const id of ['48lawsofpower', '33strategiesofwar']) assert.ok(members.some(book => book.id === id), id);
  for (const item of review.books) assert.ok(byId[resolve(item.key)], item.key);
});

test('the Altın Kitaplar editions are shown, each confirmed on two different sites', () => {
  const host = url => new URL(url).hostname.replace(/^www\./, '');
  const shown = {
    artofseduction: 'Baştan Çıkarma Sanatı',
    fiftiethlaw: 'İktidarın 50. Yasası',
    mastery: 'Ustalık',
    lawsofhumannature: 'İnsan Doğasının Yasaları',
    dailylaws: 'Her Güne Bir Yasa',
  };
  for (const [key, title] of Object.entries(shown)) {
    const book = byId[resolve(key)];
    assert.equal(displayTitle(book), title, key);
    assert.equal(translationStatus(book).status, 'available', key);
    const item = review.books.find(entry => entry.key === key);
    assert.notEqual(host(item.edition.sourceUrl), host(item.edition.secondSourceUrl), key);
  }
});

test('the newest book has no Turkish edition yet and keeps its English title and cover', () => {
  const book = byId[resolve('lawofthesublime')];
  assert.notEqual(translationStatus(book).status, 'available');
  assert.equal(displayTitle(book), 'The Law of the Sublime');
  assert.equal(book.cover.scope, 'Uluslararası baskı kapağı');
});

test('every new book has a Turkish reason and purpose without semicolons or long dashes', () => {
  for (const item of review.books.filter(entry => !entry.existingId)) {
    for (const field of ['reason', 'purpose']) assert.doesNotMatch(item[field], /[;—]/, `${item.key}: ${field}`);
    assert.match(item.purpose, /için okuyun\.$/, item.key);
  }
});

test('an author’s full list is not an independent recommendation', () => {
  assert.ok(selection.notSelections[review.id]);
});
