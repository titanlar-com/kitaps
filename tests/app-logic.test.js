import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readingSummary, stampReadingDate } from '../src/reading.js';
import { catalogListing } from '../src/ui/react/app/listing.js';
import { emptyFilters, prepareBooks } from '../src/library.js';

// Business rules that lived in App.jsx's handlers (ADR 002, phase 3), pinned before they move.
const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog.json', import.meta.url)));
const books = prepareBooks(catalog.books);

test('marking a book as being read or read fills its start or finish day once, and only then', () => {
 const personal = { queue: [], reading: {} };
 const started = stampReadingDate(personal, 'goal', 'okunuyor', '2026-11-07');
 assert.equal(started.reading.goal.startedAt, '2026-11-07');
 assert.equal(started.reading.goal.finishedAt, '');
 // A day already written is kept.
 const again = stampReadingDate(started, 'goal', 'okunuyor', '2026-12-01');
 assert.equal(again.reading.goal.startedAt, '2026-11-07');
 const finished = stampReadingDate(started, 'goal', 'okundu', '2026-11-20');
 assert.equal(finished.reading.goal.finishedAt, '2026-11-20');
 assert.equal(finished.reading.goal.startedAt, '2026-11-07');
 // Other marks leave the reading record alone, and nothing is changed in place.
 assert.equal(stampReadingDate(personal, 'goal', 'alindi', '2026-11-07'), personal);
 assert.deepEqual(personal, { queue: [], reading: {} });
});

test('the catalogue listing filters the shelf, keeps the page in range and cuts the page out', () => {
 const states = { goal: ['alindi'], builttolast: ['alindi', 'okundu'] };
 const listing = (view, page, pageSize = 24) => catalogListing({ books, states, view, filters: emptyFilters(), sort: 'title', page, pageSize, rankings: {} });
 const all = listing('books', 1);
 assert.equal(all.filtered.length, books.length);
 assert.equal(all.displayed.length, 24);
 assert.equal(all.pages, Math.ceil(books.length / 24));
 // A page past the end shows the last one.
 const last = listing('books', 9999);
 assert.equal(last.currentPage, last.pages);
 assert.deepEqual(last.displayed, all.filtered.slice((last.pages - 1) * 24));
 // The owned shelf holds only owned books, and counts them.
 const owned = listing('owned', 1);
 assert.deepEqual(owned.filtered.map(book => book.id).sort(), ['builttolast', 'goal']);
 assert.equal(owned.ownedCount, 2);
 assert.equal(owned.pages, 1);
 // An empty shelf still has one page.
 assert.equal(listing('favorites', 3).pages, 1);
 assert.equal(listing('favorites', 3).currentPage, 1);
});

// "Aldıklarımı gizle" (owner's request, 7 November 2026): on by default, it takes the
// purchased books out of the catalogue. The owned shelf, which exists to show them, keeps them.
// The owner, 13 December 2026: the switch hides them on Favoriler too.
test('hiding purchased books removes them from the catalogue and favourites but not from the owned shelf', () => {
 const states = { goal: ['alindi', 'onemli'], builttolast: ['alindi', 'okundu'], meditations: ['onemli'] };
 const listing = (view, hideOwned) => catalogListing({ books, states, view, filters: emptyFilters(), sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned });
 const hidden = listing('books', true);
 assert.equal(hidden.filtered.length, books.length - 2);
 assert.ok(!hidden.filtered.some(book => ['goal', 'builttolast'].includes(book.id)));
 assert.equal(listing('books', false).filtered.length, books.length);
 assert.deepEqual(listing('owned', true).filtered.map(book => book.id).sort(), ['builttolast', 'goal']);
 assert.deepEqual(listing('favorites', true).filtered.map(book => book.id), ['meditations']);
 assert.deepEqual(listing('favorites', false).filtered.map(book => book.id).sort(), ['goal', 'meditations']);
});

// The redesign's header counters and reading summary (docs/UI-REDESIGN.md, phases 2 and 3).
test('the listing counts favourites on every shelf, whether or not purchases are hidden', () => {
 const states = { goal: ['alindi', 'onemli'], meditations: ['onemli'], builttolast: ['okundu'] };
 for (const view of ['books', 'owned', 'favorites', 'queue']) for (const hideOwned of [true, false]) {
  const listing = catalogListing({ books, states, view, filters: emptyFilters(), sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned });
  assert.equal(listing.favoriteCount, 2, `${view}, hideOwned ${hideOwned}`);
  assert.equal(listing.ownedCount, 1);
 }
});

test('the reading summary counts each mark once and gives the read share of the catalogue', () => {
 const states = { goal: ['alindi', 'okundu'], meditations: ['onemli', 'okunuyor'], builttolast: ['okundu', 'bulunamadi'], unknown: ['okundu', 'bulunamadi'] };
 const summary = readingSummary({ books, states, queue: ['goal', 'meditations', 'missing'] });
 assert.deepEqual(summary, { total: books.length, read: 2, reading: 1, owned: 1, favorites: 1, missing: 1, queued: 2, readShare: 2 / books.length });
 // Records for books the catalogue no longer has, and queue entries for them, are left out.
 const empty = readingSummary({ books, states: {}, queue: [] });
 assert.deepEqual(empty, { total: books.length, read: 0, reading: 0, owned: 0, favorites: 0, missing: 0, queued: 0, readShare: 0 });
 assert.equal(readingSummary({ books: [], states, queue: [] }).readShare, 0, 'an empty catalogue does not divide by zero');
});

// Filtering by a reading mark asks for those books by name, so purchases stay in that list
// (redesign phase 3, 8 November 2026): the reading band's "Okunan" count opens exactly its books.
test('hiding purchases leaves the books the reader asks for by a reading mark', () => {
 const states = { goal: ['alindi', 'okundu'], builttolast: ['okundu'] };
 const read = catalogListing({ books, states, view: 'books', filters: { ...emptyFilters(), states: ['okundu'] }, sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned: true });
 assert.deepEqual(read.filtered.map(book => book.id).sort(), ['builttolast', 'goal']);
 // Without a reading-mark filter the switch still takes purchases out.
 const browsing = catalogListing({ books, states, view: 'books', filters: emptyFilters(), sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned: true });
 assert.ok(!browsing.filtered.some(book => book.id === 'goal'));
});

// Review of 8 November 2026: when a reading-mark filter brings back purchases that the switch
// hides while browsing, the page says so; the listing reports it.
test('the listing says when a reading-mark filter shows purchases the switch would hide', () => {
 const states = { goal: ['alindi', 'okundu'], builttolast: ['okundu'] };
 const listing = (filters, hideOwned = true, view = 'books') => catalogListing({ books, states, view, filters: { ...emptyFilters(), ...filters }, sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned });
 assert.equal(listing({ states: ['okundu'] }).showsHiddenPurchases, true);
 assert.equal(listing({ states: ['okundu'] }, false).showsHiddenPurchases, false, 'the switch is off');
 assert.equal(listing({}).showsHiddenPurchases, false, 'no reading-mark filter');
 assert.equal(listing({ states: ['okunuyor'] }).showsHiddenPurchases, false, 'no purchased book in the result');
 assert.equal(listing({ states: ['okundu'] }, true, 'owned').showsHiddenPurchases, false, 'the owned shelf shows purchases anyway');
});

// The owner, 13 December 2026: a search asks for books by name too, so it finds a purchased book
// while the switch hides purchases, and the page says why the book shows. Before, the hidden
// title sent the search on to looser matches: "İrade Eğitimi" showed Porter's Rekabet Stratejisi.
test('a search finds the purchases the switch hides while browsing, and the listing says so', () => {
 const states = { leducationdelavolonte: ['alindi'], goal: ['alindi', 'onemli'] };
 const listing = (filters, hideOwned = true, view = 'books') => catalogListing({ books, states, view, filters: { ...emptyFilters(), ...filters }, sort: 'title', page: 1, pageSize: 24, rankings: {}, hideOwned });
 const found = listing({ query: 'İrade Eğitimi' });
 assert.deepEqual(found.filtered.map(book => book.id), ['leducationdelavolonte']);
 assert.equal(found.showsHiddenPurchases, true);
 assert.equal(listing({ query: 'İrade Eğitimi' }, false).showsHiddenPurchases, false, 'the switch is off');
 assert.deepEqual(listing({ query: 'Goldratt' }, true, 'favorites').filtered.map(book => book.id), ['goal'], 'favourites too');
 assert.ok(!listing({ query: '  ' }).filtered.some(book => book.id === 'leducationdelavolonte'), 'a blank search is browsing');
 assert.equal(listing({ query: 'Meditations' }).showsHiddenPurchases, false, 'no purchase found');
});
