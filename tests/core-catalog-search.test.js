import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { emptyFilters, filterBooks, prepareBooks, sortBooks } from '../src/library.js';
import { prepareSearch, searchBooks } from '../src/core/catalog/search.js';

// The catalogue search (owner's decision, 12 December 2026): MiniSearch decides which books stay in
// the list, and the list keeps the order it already had, the reading priority by default. A word
// matches from its start, a long word forgives a typo, and the notes count only when no title,
// author or edition matches.
const book = (id, title, extra = {}) => ({ id, title, titleTr: title, author: 'Yazar', aliases: [], editions: [], notes: [], categories: [], collectionIds: [], groupIds: [], origins: [], memberships: [], years: [], ...extra });
const ids = (books, query) => filterBooks(books, { ...emptyFilters(), query }).map(item => item.id);

test('a word matches from its start, not from its middle', () => {
  const books = prepareBooks([book('devlet', 'Devlet'), book('evren', 'Evren')]);
  assert.deepEqual(ids(books, 'ev'), ['evren']);
});

test('Turkish letters typed narrow the match, and plain letters find both spellings', () => {
  const books = prepareBooks([book('ask', 'Aşk ve Gurur'), book('askeri', 'Askeri Tarih'), book('dusunmek', 'Sistemlerle Düşünmek')]);
  assert.deepEqual(ids(books, 'aşk'), ['ask']);
  assert.deepEqual(ids(books, 'ask'), ['ask', 'askeri']);
  assert.deepEqual(ids(books, 'SISTEMLERLE DUSUNMEK'), ['dusunmek']);
  assert.deepEqual(ids(books, 'düşünmek'), ['dusunmek']);
});

test('an English capital I and a Turkish dotted İ read as the same i', () => {
  const books = prepareBooks([book('innovation', 'Innovation and Entrepreneurship'), book('ilyada', 'İlyada', { author: 'Homeros' })]);
  for (const query of ['innovation', 'Innovation', 'INNOVATION']) assert.deepEqual(ids(books, query), ['innovation'], query);
  for (const query of ['ilyada', 'İlyada', 'ILYADA']) assert.deepEqual(ids(books, query), ['ilyada'], query);
});

test('a long word forgives a typo, a short word does not', () => {
  const books = prepareBooks([book('strateji', 'Strateji'), book('drucker', 'Etkin Yönetici', { author: 'Peter F. Drucker' }), book('evren', 'Evren')]);
  assert.deepEqual(ids(books, 'stratji'), ['strateji']);
  assert.deepEqual(ids(books, 'drukcer'), ['drucker']);
  assert.deepEqual(ids(books, 'evrn'), []);
});

test('a typo is forgiven only when the words as typed find nothing', () => {
  // "Doruker" is two letters from "Drucker": a correct "drucker" must not bring Füsun Doruker's translations.
  const books = prepareBooks([
    book('drucker', 'Etkin Yönetici', { author: 'Peter F. Drucker' }),
    book('savas', '33 Stratejide Savaş', { author: 'Robert Greene', verifiedEdition: { publisher: 'Altın Kitaplar', translators: ['Füsun Doruker'] } }),
  ]);
  assert.deepEqual(ids(books, 'drucker'), ['drucker']);
  assert.deepEqual(ids(books, 'doruker'), ['savas']);
  assert.ok(ids(books, 'drukcer').includes('drucker'), 'a misspelt name still finds the author');
});

test('every word typed must match the book', () => {
  const books = prepareBooks([book('iyi', 'İyi Strateji / Kötü Strateji'), book('strateji', 'Strateji')]);
  assert.deepEqual(ids(books, 'iyi strateji'), ['iyi']);
});

test('the notes count only when no name matches, and then only as whole words', () => {
  const books = prepareBooks([
    book('guc', 'Güç Yasası'),
    book('atomik', 'Atomik Alışkanlıklar', { notes: [{ text: 'Küçük adımların güç kazandırdığını anlatır.' }] }),
  ]);
  assert.deepEqual(ids(books, 'güç'), ['guc']);
  assert.deepEqual(ids(books, 'adımların'), ['atomik']);
  assert.deepEqual(ids(books, 'adım'), []);
});

// The owner's request of 12 December 2026: anything the book page shows can be typed and found.
const catalog = {
  categories: [{ id: 'strategy', label: 'Strateji ve rekabet' }],
  collections: [{ id: 'time', title: 'TIME · 25 etkili yönetim kitabı', short: 'TIME', mark: 'TIME', description: 'Yönetim düşüncesini şekillendiren kitaplar.' }],
  groups: [{ id: 'time:0', title: 'Tam seçki', collectionId: 'time' }],
  readingGuides: { purposes: { full: 'Rakiplerden ayrışan bir konum seçmek için okuyun.' }, sources: { full: [{ label: 'Kitap tanıtımı · Open Library', url: 'https://openlibrary.org/' }] } },
  sourceTags: { korunan: 'Korunan' },
};
const full = book('full', 'Competitive Strategy', {
  titleTr: 'Rekabet Stratejisi', originalTitle: 'Competitive Strategy: Techniques for Analyzing Industries', originalPublisher: 'Free Press', author: 'Michael E. Porter',
  categories: ['strategy'], collectionIds: ['time'], groupIds: ['time:0'], tags: ['korunan'], years: [1980], addedAt: '2026-10-22', childAge: '14+', childCaution: 'Uzun ve teknik bir kitap.',
  memberships: [{ collectionId: 'time', groupId: 'time:0', award: 'Kazanan', awardYear: 1981, role: 'Başlangıç kitabı', note: 'Sektör analizinin temel kitabı.' }],
  cover: { title: 'Rekabet Stratejisi', publisher: 'Sistem Yayıncılık', isbn: '9789753220019', author: 'Michael E. Porter' },
  verifiedEdition: { title: 'Rekabet Stratejisi', publisher: 'Sistem Yayıncılık', isbn: '9789753220019', translators: ['Gülen Ulubilgen'], editors: ['Ayşe Editör'], translationEditors: ['Bora Redaktör'], note: 'Gözden geçirilmiş baskı.', correction: 'Çevirmen adı düzeltildi.' },
  translationResearch: { status: 'available', edition: { title: 'Rekabet Stratejisi', publisher: 'Nobel Akademik', isbn: '9786053201236', translators: ['Cem Çevirmen'] } },
  editions: [{ translator: 'Eski Çevirmen', publisher: 'Eski Yayınevi', note: 'Arşiv notu: kısaltılmış metin.', alt: { name: 'Diğer Çevirmen', publisher: 'Diğer Yayınevi' } }],
  sourceIssue: { note: 'Kaynaklar baskı yılında çelişiyor.' },
  pageCounts: { '9789753220019': { pages: 456 } },
});
const other = book('other', 'Başka Bir Kitap');

test('every name, title, code and subject the book page shows finds the book', () => {
  const books = prepareBooks([other, full], catalog);
  for (const query of ['Rekabet Stratejisi', 'Competitive Strategy', 'Analyzing Industries', 'Free Press', 'Porter', 'Gülen Ulubilgen', 'Ayşe Editör', 'Bora Redaktör',
    'Cem Çevirmen', 'Nobel Akademik', 'Sistem Yayıncılık', 'Eski Çevirmen', 'Eski Yayınevi', 'Diğer Çevirmen', 'Diğer Yayınevi', '9789753220019', '9786053201236',
    'Strateji ve rekabet', 'rekabet', 'TIME', 'etkili yönetim']) assert.deepEqual(ids(books, query), ['full'], query);
});

test('every note, purpose, year, page count and date on the book page finds the book', () => {
  const books = prepareBooks([other, full], catalog);
  for (const query of ['rakiplerden ayrışan', 'konum seçmek', 'Open Library', 'Korunan', 'Kazanan', 'Başlangıç kitabı', 'sektör analizinin', 'gözden geçirilmiş', 'çevirmen adı düzeltildi',
    'kısaltılmış metin', 'baskı yılında çelişiyor', 'uzun ve teknik', '14+', '1980', '456', '22 Ekim 2026', 'Yönetim düşüncesini', 'Tam seçki']) assert.deepEqual(ids(books, query), ['full'], query);
});

test('a list heading that names a writer does not bring the other writers on that list', () => {
  const lists = { groups: [{ id: 'kurucular', title: 'Bir işletme nasıl yönetilir? Drucker, Fayol, Taylor', collectionId: 'c' }] };
  const books = prepareBooks([
    book('drucker', 'Etkin Yönetici', { author: 'Peter F. Drucker', groupIds: ['kurucular'] }),
    book('fayol', 'Genel ve Endüstriyel Yönetim', { author: 'Henri Fayol', groupIds: ['kurucular'] }),
  ], lists);
  assert.deepEqual(ids(books, 'drucker'), ['drucker']);
  assert.deepEqual(ids(books, 'işletme nasıl yönetilir'), ['drucker', 'fayol']);
});

test('a name or title match hides books that only mention the words in a note, a purpose or a year', () => {
  const books = prepareBooks([book('orwell', '1984', { author: 'George Orwell' }), book('later', 'Başka Bir Kitap', { years: [1984], notes: [{ text: 'Orwell bu kitabı övdü.' }] })]);
  assert.deepEqual(ids(books, '1984'), ['orwell']);
  assert.deepEqual(ids(books, 'orwell'), ['orwell']);
  assert.deepEqual(ids(prepareBooks([book('later', 'Başka Bir Kitap', { years: [1984] })]), '1984'), ['later']);
});

test('the search keeps the order it was given, so the reading priority still leads', () => {
  const books = prepareBooks([book('tarih', 'Strateji: Bir Tarih'), book('iyi', 'İyi Strateji / Kötü Strateji'), book('strateji', 'Strateji')]);
  assert.deepEqual(ids(books, 'strateji'), ['tarih', 'iyi', 'strateji']);
  const rankings = { strateji: { rank: 1 }, iyi: { rank: 2 }, tarih: { rank: 3 } };
  assert.deepEqual(sortBooks(filterBooks(books, { ...emptyFilters(), query: 'strateji' }), 'reading', {}, rankings).map(item => item.id), ['strateji', 'iyi', 'tarih']);
});

test('an ISBN is found with or without its hyphens, and so are the edition\'s people', () => {
  const books = prepareBooks([book('baski', 'Baskı', { verifiedEdition: { isbn: '978-975-07-0123-4', publisher: 'Örnek Yayınları', translators: ['Mazlum Beyhan'] } }), book('baska', 'Başka')]);
  assert.deepEqual(ids(books, '9789750701234'), ['baski']);
  assert.deepEqual(ids(books, '978-975-07-0123-4'), ['baski']);
  assert.deepEqual(ids(books, 'mazlum beyhan'), ['baski']);
});

test('a query of spaces or punctuation alone leaves the list as it is', () => {
  const books = prepareBooks([book('a', 'Bir'), book('b', 'İki')]);
  assert.deepEqual(ids(books, '   '), ['a', 'b']);
  assert.deepEqual(ids(books, ' - '), ['a', 'b']);
});

test('the search runs on any subset of the catalogue, and on books that were never prepared', () => {
  const books = prepareBooks([book('devlet', 'Devlet'), book('evren', 'Evren'), book('evet', 'Evet')]);
  assert.deepEqual(searchBooks(books.slice(1), 'ev').map(item => item.id), ['evren', 'evet']);
  assert.deepEqual(searchBooks([book('evren', 'Evren')], 'ev').map(item => item.id), ['evren']);
});

test('on the real catalogue a short word no longer pulls in books that only hide it inside another word', () => {
  // The owner's complaint of 12 December 2026: "aşk" listed 43 books and "ev" 259.
  const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog.json', import.meta.url), 'utf8'));
  const books = prepareBooks(catalog.books, catalog);
  const titled = start => books.find(item => (item.titleTr ?? item.title).startsWith(start)).id;
  const love = ids(books, 'aşk');
  assert.ok(!love.includes(titled('Askeri Stratejinin')), 'aşk is not the start of Askeri');
  assert.ok(!love.includes(titled('"Evet" Dedirtme')), 'aşk only hides inside başka');
  assert.ok(love.length < 10, `aşk matched ${love.length} books`);
  const home = ids(books, 'ev');
  assert.ok(home.length < 60, `ev matched ${home.length} books`);
  assert.ok(home.includes(titled('Einstein Yaşamı ve Evreni')));
});

test('every word matches from its start, the short ones too', () => {
  const books = prepareBooks([book('suc', 'Suç ve Ceza', { author: 'Fyodor Dostoyevski' }), book('ceza', 'Ceza Hukuku', { author: 'Dosdoğru Yazar' })]);
  assert.deepEqual(ids(books, 'dos suç'), ['suc']);
});

test('a number never forgives a typo', () => {
  const books = prepareBooks([book('orwell', '1984', { author: 'George Orwell' })]);
  assert.deepEqual(ids(books, '1985'), []);
  assert.deepEqual(ids(books, '198'), ['orwell'], 'the last word may still be half typed');
});

test('typed Turkish letters still narrow the match when a typo is forgiven', () => {
  const books = prepareBooks([book('tr', 'Sistemlerle Düşünmek'), book('plain', 'Dusunmek Uzerine')]);
  assert.deepEqual(ids(books, 'düşünmekk'), ['tr']);
  assert.deepEqual(ids(books, 'dusunmekk'), ['tr', 'plain']);
});

test('the steps are counted on the books the other filters kept', () => {
  // A title match in another subject must not hide a note match in the chosen subject.
  const books = prepareBooks([
    book('title', 'Strateji Sanatı', { categories: ['strategy'] }),
    book('note', 'Satranç', { categories: ['games'], notes: [{ text: 'Strateji üzerine bir oyun kitabı.' }] }),
  ]);
  assert.deepEqual(filterBooks(books, { ...emptyFilters(), query: 'strateji', categories: ['games'] }).map(item => item.id), ['note']);
});

test('a part of a prepared catalogue uses the catalogue index and does not build its own', () => {
  const books = prepareBooks([book('devlet', 'Devlet'), book('evren', 'Evren'), book('evet', 'Evet')]);
  assert.equal(prepareSearch(books), true);
  assert.equal(prepareSearch(books.slice(1)), false);
  assert.deepEqual(searchBooks(books.slice(1), 'ev').map(item => item.id), ['evren', 'evet']);
});

test('the index keeps its own copy of the list, so reordering the list cannot mix up the results', () => {
  const books = prepareBooks([book('devlet', 'Devlet'), book('evren', 'Evren')]);
  prepareSearch(books);
  books.reverse();
  assert.deepEqual(ids(books, 'ev'), ['evren']);
});

test('a book whose id is a word JavaScript objects already know is searched safely', () => {
  const catalog = { readingGuides: { purposes: {}, sources: {} }, sourceTags: {} };
  const books = prepareBooks([book('constructor', 'Kurucu'), book('toString', 'Metin')], catalog);
  assert.deepEqual(ids(books, 'kurucu'), ['constructor']);
});

test('the index can be built before the first search, so the first letter typed does not wait', () => {
  // The search field builds it when the reader touches the field (12 December 2026).
  const books = prepareBooks([book('devlet', 'Devlet'), book('evren', 'Evren')]);
  assert.equal(prepareSearch(books), true);
  assert.equal(prepareSearch(books), false, 'a second call finds the index built');
  assert.deepEqual(ids(books, 'ev'), ['evren']);
  assert.equal(prepareSearch([]), false);
});
