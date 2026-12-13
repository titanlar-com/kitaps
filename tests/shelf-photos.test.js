import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {translationStatus,displayTitle} from '../src/translation.js';

const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const source=read('../data/shelf-photos.json');
const catalog=read('../src/catalog.json');
const byId=Object.fromEntries(catalog.books.map(book=>[book.id,book]));
const resolve=reference=>catalog.mapping[`shelfphotos:${reference}`]||reference;

test('each photographed book is one catalog book in the group of its photo’s day',()=>{
 assert.equal(new Set(source.books.map(item=>resolve(item.key))).size,source.books.length);
 for(const group of source.groups)assert.match(group.id,/^\d{4}-\d{2}-\d{2}$/);
 for(const item of source.books){
  const book=byId[resolve(item.key)];
  assert.ok(book,item.key);
  assert.ok(book.memberships.some(entry=>entry.groupId===`${source.id}:${item.group}`),item.key);
  if(item.existingId)assert.equal(book.id,item.existingId,item.key);
  else assert.deepEqual(book.origins,['shelfphotos'],item.key);
 }
});

test('being on the shelf is not a purchase mark, and an unverified edition is not shown as Turkish',()=>{
 assert.match(source.note,/satın alındı işareti değildir/);
 for(const item of source.books.filter(entry=>!entry.existingId)){
  const status=translationStatus(byId[resolve(item.key)]).status;
  if(!item.edition)assert.notEqual(status,'available',item.key);
 }
});

// The owner wrote two names on 13 December 2026: Moriya's 36 stratagems and Munenori's Hayat Veren Kılıç.
test('the two books the owner listed on 13 December 2026 show their Turkish edition and their companions',()=>{
 const host=url=>new URL(url).hostname.replace(/^www\./,'');
 const expected={moriya36:['Savaş Sanatlarında 36 Gizli Strateji','9789944756136','Kırmızı Kedi Yayınevi','三十六计'],munenorikilic:['Hayat Veren Kılıç: Asıl Başarı Zihindedir','9786258361391','Maya Kitap','五輪書gorinnosho']};
 for(const [key,[title,isbn,publisher,companion]] of Object.entries(expected)){
  const item=source.books.find(entry=>entry.key===key);
  assert.equal(item?.group,'2026-12-13',key);
  assert.equal(item.role,'Liste',key);
  const book=byId[resolve(key)];
  assert.equal(displayTitle(book),title,key);
  assert.equal(translationStatus(book).status,'available',key);
  assert.equal(book.verifiedEdition.isbn,isbn,key);
  assert.equal(book.verifiedEdition.publisher,publisher,key);
  assert.equal(book.verifiedEdition.translators.length,1,key);
  assert.notEqual(host(book.verifiedEdition.sourceUrl),host(book.verifiedEdition.secondSourceUrl),key);
  assert.equal(book.cover.isbn,isbn,key);
  assert.ok(fs.statSync(new URL(`../public/${book.cover.src}`,import.meta.url)).size>1000,key);
  assert.ok(book.pageCounts?.[isbn]?.pages>0,key);
  assert.ok(catalog.readingGuides.overrides[book.id]?.companions?.some(entry=>entry.id===companion),key);
  for(const text of [item.reason,item.purpose])assert.doesNotMatch(text,/[;—–→]/,key);
  assert.match(item.purpose,/için okuyun\./,key);
 }
 assert.equal(source.groups.find(group=>group.id==='2026-12-13').title,'13 Aralık 2026 siparişi, sepeti ve listesi');
});

// On 13 December 2026 the owner sent the covers of their own copies. They name the
// publishers the shelf photo of 12 December could not show. Payot is owned in two editions.
test('the owner’s covers of 13 December 2026 give Payot, Giblin and Duhigg their Turkish editions',()=>{
 const expected={
  payotvolonte:{title:'İrade Terbiyesi',publisher:'Koridor Yayıncılık',isbn:'9786057572509',translators:['Süleyman Doğru'],pages:343},
  giblinustalik:{title:'İnsan İlişkilerinde Ustalık',publisher:'Sistem Yayıncılık',isbn:undefined,translators:[],pages:undefined},
  powerofhabit:{title:'Alışkanlıkların Gücü',publisher:'Boyner Yayınları',isbn:'9789757004677',translators:['Handan Balkara Çevikus'],pages:432},
 };
 for(const [key,{title,publisher,isbn,translators,pages}] of Object.entries(expected)){
  const item=source.books.find(entry=>entry.key===key);
  const book=byId[resolve(key)];
  assert.ok(book,key);
  assert.equal(displayTitle(book),title,key);
  assert.equal(translationStatus(book).status,'available',key);
  assert.equal(book.verifiedEdition.publisher,publisher,key);
  assert.equal(book.verifiedEdition.isbn,isbn,key);
  assert.deepEqual(book.verifiedEdition.translators,translators,key);
  assert.equal(book.cover.publisher,publisher,key);
  assert.equal(book.cover.isbn,isbn,key);
  assert.equal(book.cover.language,'tr',key);
  assert.match(book.cover.localCopy,/kitaplığın sahibi/i,key);
  assert.ok(fs.statSync(new URL(`../public/${book.cover.src}`,import.meta.url)).size>1000,key);
  assert.equal(book.sourceIssue,undefined,key);
  assert.equal(item.issue,undefined,key);
  if(pages)assert.equal(book.pageCounts?.[isbn]?.pages,pages,key);
  for(const text of [item.reason,item.purpose].filter(Boolean))assert.doesNotMatch(text,/[;—–→]/,key);
 }
 // Both of the owner's Payot editions can be found by their own titles.
 const payot=byId[resolve('payotvolonte')];
 assert.ok(payot.aliases.includes('İrade Eğitimi'));
 assert.match(source.books.find(entry=>entry.key==='payotvolonte').reason,/İş Bankası/);
});
