import { booksForShelf, filterBooks, sortBooks } from './query.js';
import { searchTerms } from './search.js';

// The catalogue as a page shows it (ADR 002, phase 3; in the data core since ADR 003): the shelf the view stands for, the
// filtered and sorted list, and the page cut out of it. A page past the end shows the last one,
// and an empty list still has one page. Pure, so tests/app-logic.test.js and the characterization tests check it in Node.
// hideOwned ("Aldıklarımı gizle", on by default) takes purchased books out of the
// catalogue and, since the owner's request of 13 December 2026, out of the favourites; the owned
// shelf, a filter by reading mark and, since the owner's choice of 13 December 2026, a search keep them.
export function catalogListing({ books, states, view, filters, sort, page, pageSize, rankings, hideOwned = false }) {
 const hides = hideOwned && (view === 'books' || view === 'favorites');
 const all = booksForShelf(books, states, view === 'owned' ? 'owned' : view === 'favorites' ? 'favorites' : 'catalog');
 // A filter by reading mark, or a search, asks for books by name, so purchases stay in it.
 // Hidden, a searched title sent the search on to looser matches: "İrade Eğitimi" found Porter.
 const asksByName = Boolean(filters.states?.length) || searchTerms(filters.query ?? '').length > 0;
 const shelf = hides && !asksByName ? all.filter(book => !(states[book.id] || []).includes('alindi')) : all;
 const ownedCount = booksForShelf(books, states, 'owned').length;
 // The header's counters: every favourite and every purchase, whatever the view hides.
 const favoriteCount = booksForShelf(books, states, 'favorites').length;
 const filtered = sortBooks(filterBooks(shelf, filters, states), sort, states, rankings, filters);
 const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
 const currentPage = Math.min(page, pages);
 const displayed = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
 // The page says so when a reading-mark filter or a search brings back purchases the switch hides while browsing.
 const showsHiddenPurchases = hides && asksByName && filtered.some(book => (states[book.id] || []).includes('alindi'));
 // The list without the switch: what search engines are told cannot depend on what this reader bought.
 const open = shelf.length === all.length ? filtered : sortBooks(filterBooks(all, filters, states), sort, states, rankings, filters);
 const publicListing = { total: open.length, pages: Math.max(1, Math.ceil(open.length / pageSize)), books: open.slice((currentPage - 1) * pageSize, currentPage * pageSize) };
 return { shelf, ownedCount, favoriteCount, filtered, pages, currentPage, displayed, showsHiddenPurchases, publicListing };
}
