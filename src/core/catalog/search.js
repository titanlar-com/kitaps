import MiniSearch from 'minisearch';
import { formatDay, yearText } from '../text.js';

// The catalogue search (owner's decisions, 12 December 2026). MiniSearch decides which books stay in
// a list. It never orders them: the list keeps the order it was given, the reading priority by
// default. Anything the book page shows can be typed and found. The rules:
// - A word matches a name from its start ("ev" finds "Evren", not "Devlet"). Every word typed must
//   match.
// - Typed Turkish letters narrow the match ("aşk" is not "Askeri"); plain letters find both.
// - The search widens in three steps and stops at the first that finds a book in the given list:
//   1. the book's names, as typed: titles, people, publishers, ISBNs, subjects and collections;
//   2. the same names forgiving a typo in a long word: one letter from 5 letters, two from 7, never
//      in a number (so a correct "drucker" never brings the translator "Doruker");
//   3. the book's descriptions as well, as whole words: notes, reading purpose, list headings,
//      awards, roles, edition notes, years, page counts and the day it was added. A list heading is
//      a sentence ("... Drucker, Fayol, Taylor"), so it never outranks a writer's own name.

const NAMES = 'names';
const DESCRIPTIONS = 'descriptions';
// Each Turkish letter as its base letter and combining mark (the NFD form keepTurkish compares).
// Written as escapes, so an editor that recomposes text cannot silently turn them into one character.
const TURKISH_MARKS = new Set(['c\u0327', 's\u0327', 'g\u0306', 'o\u0308', 'u\u0308']);

// "I" lowercases to "ı" in Turkish and to "i" in English. The catalogue holds both languages, so
// the two read as one "i"; ç, ğ, ö, ş and ü stay, and every other accent goes ("é" is "e").
const lower = text => String(text ?? '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i');
const keepTurkish = word => word.normalize('NFD').replace(/(.)([\u0300-\u036f]+)/gu, (all, letter, marks) => (TURKISH_MARKS.has(letter + marks) ? all : letter)).normalize('NFC');
const plain = word => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const words = text => lower(text).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// Each word is indexed as written (Turkish letters kept) and in plain letters, and a hyphenated
// number such as an ISBN also as its digits alone.
function indexTerms(text) {
  const terms = [];
  for (const word of words(text)) {
    const kept = keepTurkish(word);
    const folded = plain(kept);
    terms.push(kept);
    if (folded !== kept) terms.push(folded);
  }
  for (const run of lower(text).match(/\d[\dx]*(?:-[\dx]+)+/g) ?? []) terms.push(run.replace(/-/g, ''));
  return terms;
}

/** The words a query searches for, as the index holds them. No words: nothing to search for. */
export const searchTerms = query => words(query).map(keepTurkish);

// The catalogue's own names for what a book only refers to by id: subjects, collections, lists,
// reading purposes and source tags. Without a catalogue only the book's own words are searched.
function searchContext(catalog) {
  const byId = (list, pick) => new Map((list ?? []).map(item => [item.id, pick(item)]));
  return {
    categories: byId(catalog?.categories, item => item.label),
    collections: byId(catalog?.collections, item => [item.title, item.short, item.mark]),
    collectionNotes: byId(catalog?.collections, item => [item.tag, item.description]),
    groups: byId(catalog?.groups, item => item.title),
    purposes: catalog?.readingGuides?.purposes ?? {},
    sources: catalog?.readingGuides?.sources ?? {},
    tags: catalog?.sourceTags ?? {},
  };
}

const own = (object, key) => (object && Object.hasOwn(object, key) ? object[key] : undefined);
const join = values => values.flat(3).filter(value => value !== undefined && value !== null && value !== '').join(' ');
const labels = (map, ids) => (ids ?? []).map(id => map.get(id));
function searchDocument(book, position, context) {
  const verified = book.verifiedEdition ?? {};
  const researched = book.translationResearch?.edition ?? {};
  const editions = book.editions ?? [];
  const memberships = book.memberships ?? [];
  return {
    id: position,
    [NAMES]: join([
      book.title, book.titleTr, book.originalTitle, book.cover?.title, book.aliases ?? [], verified.title, researched.title, editions.map(e => [e.turkish, e.original]),
      book.author, book.cover?.author, verified.translators ?? [], verified.editors ?? [], verified.translationEditors ?? [], researched.translators ?? [], editions.map(e => [e.translator, e.alt?.name]),
      book.originalPublisher, book.cover?.publisher, verified.publisher, researched.publisher, editions.map(e => [e.publisher, e.alt?.publisher]), book.publication?.venue,
      book.cover?.isbn, verified.isbn, researched.isbn, Object.keys(book.pageCounts ?? {}), book.publication?.doi,
      labels(context.categories, book.categories), labels(context.collections, book.collectionIds),
    ]),
    [DESCRIPTIONS]: join([
      (book.notes ?? []).map(note => note.text), own(context.purposes, book.id), (own(context.sources, book.id) ?? []).map(source => source.label),
      (book.tags ?? []).map(tag => own(context.tags, tag)), labels(context.collectionNotes, book.collectionIds), labels(context.groups, book.groupIds),
      memberships.map(m => [m.award, m.awardYear, m.role, m.note]),
      verified.note, verified.correction, verified.sourceLanguage, editions.map(e => e.note), book.sourceIssue?.note, book.childCaution, book.childAge,
      (book.years ?? []).map(yearText), Object.values(book.pageCounts ?? {}).map(count => count?.pages), formatDay(book.addedAt),
    ]),
  };
}

const typos = term => (/\d/.test(term) ? 0 : term.length >= 7 ? 2 : term.length >= 5 ? 1 : 0);
// Every word matches a name from its start: the last word may still be half typed, and a Turkish
// suffix follows the stem ("strateji" finds "stratejileri"). A description matches whole words only.
const clause = (term, step) => {
  const names = { queries: [term], fields: [NAMES], prefix: true, fuzzy: step.typos ? typos(term) : 0 };
  return step.descriptions ? { combineWith: 'OR', queries: [names, { queries: [term], fields: [DESCRIPTIONS], prefix: false, fuzzy: 0 }] } : names;
};
const STEPS = [{ typos: false, descriptions: false }, { typos: true, descriptions: false }, { typos: true, descriptions: true }];

/** One index over a list of books, built the first time it is searched. */
class BookIndex {
  #books;
  #catalog;
  #index = null;
  constructor(books, catalog) {
    // A copy: the results are positions in this list, so the caller reordering theirs cannot mix them up.
    this.#books = [...books];
    this.#catalog = catalog;
  }
  /** Builds the index unless it is built already. True when it had to be built. */
  build() {
    if (this.#index) return false;
    const context = searchContext(this.#catalog);
    this.#index = new MiniSearch({ fields: [NAMES, DESCRIPTIONS], tokenize: indexTerms, processTerm: term => term || null });
    this.#index.addAll(this.#books.map((book, position) => searchDocument(book, position, context)));
    return true;
  }
  /** The books that match every term in one step, as a set of the book records themselves. */
  find(terms, step) {
    this.build();
    const query = { combineWith: 'AND', queries: terms.map(term => clause(term, step)) };
    return new Set(this.#index.search(query, { tokenize: text => [text], processTerm: term => term }).map(result => this.#books[result.id]));
  }
}

// A prepared catalogue shares one index across every subset of it (a shelf, a filtered list).
const shared = new WeakMap();
// A list that was never prepared (a test, a script) gets its own index, kept while the list lives.
const ownIndex = new WeakMap();

/** Gives prepared books one shared index, so any subset of them is searched without rebuilding.
 * `catalog` names the subjects, collections, lists and purposes the books refer to by id. */
export function shareSearchIndex(books, catalog) {
  const index = new BookIndex(books, catalog);
  for (const book of books) shared.set(book, index);
}

function indexFor(books) {
  const common = shared.get(books[0]);
  if (common && books.every(book => shared.get(book) === common)) return common;
  if (!ownIndex.has(books)) ownIndex.set(books, new BookIndex(books));
  return ownIndex.get(books);
}

/** Builds the index for these books now, before the first search. True when it had to be built. */
export const prepareSearch = books => books.length > 0 && indexFor(books).build();

/** The books that match the query, in the order given. An empty query keeps them all. */
export function searchBooks(books, query) {
  const terms = searchTerms(query);
  if (!terms.length || !books.length) return [...books];
  const index = indexFor(books);
  // The typo step is skipped when no word is long enough to forgive one: it would repeat step 1.
  const steps = terms.some(term => typos(term) > 0) ? STEPS : STEPS.filter(step => step.typos === step.descriptions);
  let found = [];
  for (const step of steps) {
    const hits = index.find(terms, step);
    found = books.filter(book => hits.has(book));
    if (found.length) break;
  }
  return found;
}
