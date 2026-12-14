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
  // The collection made this record. A later collection may join it by existingId.
  else assert.equal(book.origins[0],'shelfphotos',item.key);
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

// On 14 December 2026 the owner photographed eight books they bought. Six were new to the
// catalogue. Seçkin gives every printing its own ISBN, so each shows the printing on the spine.
test('the owner’s photo of 14 December 2026 adds six books with the printings on their spines',()=>{
 const host=url=>new URL(url).hostname.replace(/^www\./,'');
 const expected={
  gallotedgibikonus:{title:'TED Gibi Konuş: Dünyanın En İyi Beyinlerine Göre Topluluk Önünde Konuşmanın 9 Sırrı',isbn:'9786059851558',publisher:'Aganta Kitap',translators:['Figen Bingül'],pages:280,status:'available'},
  carnegiecatisma:{title:'Hayatınızdaki Çatışmalardan Kurtulun',isbn:'9786057879899',publisher:'Salon Yayınları',translators:['Eda Aksan Pak'],pages:176,status:'available'},
  kilicinovasyonyonetimi:{title:'İnovasyon ve İnovasyon Yönetimi',isbn:'9789750226458',publisher:'Seçkin Yayıncılık',translators:[],pages:261,status:'original'},
  kilicyeniurun:{title:'Yeni Ürün Geliştirmede İnovasyon (Yeni Ürün İnovasyonu)',isbn:'9789750226465',publisher:'Seçkin Yayıncılık',translators:[],pages:200,status:'original'},
  yitmenyazilimtesti:{title:'Bilgi Teknolojileri Projelerinin Başarısı İçin Yazılım Testi - İş Analizi - Kullanılabilirlik',isbn:'9789750233456',publisher:'Seçkin Yayıncılık',translators:[],pages:207,status:'original'},
  curabilisim:{title:'Yöneticiler İçin Bilişim Teknolojileri ve Enformasyon Sistemleri',isbn:'9789753225243',publisher:'Sistem Yayıncılık',translators:[],pages:232,status:'original'},
 };
 for(const [key,{title,isbn,publisher,translators,pages,status}] of Object.entries(expected)){
  const item=source.books.find(entry=>entry.key===key);
  assert.equal(item?.group,'2026-12-14',key);
  assert.equal(item.existingId,undefined,key);
  const book=byId[resolve(key)];
  assert.ok(book,key);
  assert.equal(translationStatus(book).status,status,key);
  assert.equal(book.verifiedEdition.title,title,key);
  assert.equal(book.verifiedEdition.isbn,isbn,key);
  assert.equal(book.verifiedEdition.publisher,publisher,key);
  assert.deepEqual(book.verifiedEdition.translators,translators,key);
  assert.notEqual(host(book.verifiedEdition.sourceUrl),host(book.verifiedEdition.secondSourceUrl),key);
  assert.equal(book.cover.isbn,isbn,key);
  assert.equal(book.cover.language,'tr',key);
  assert.ok(fs.statSync(new URL(`../public/${book.cover.src}`,import.meta.url)).size>1000,key);
  assert.equal(book.pageCounts?.[isbn]?.pages,pages,key);
  for(const text of [item.reason,item.purpose])assert.doesNotMatch(text,/[;—–→]/,key);
  assert.match(item.purpose,/için okuyun\./,key);
 }
 // The spine of Yitmen's book says "2. Baskı", and the book page names that printing.
 assert.match(byId[resolve('yitmenyazilimtesti')].verifiedEdition.note,/2\. baskı/);
 // Two photographed books were already in the catalogue; they join the day's group.
 for(const id of ['intelligentthinking','sprinthowtosolvebigproblemsandtestnewideasinjustfivedays'])
  assert.ok(source.books.some(entry=>entry.group==='2026-12-14'&&entry.existingId===id),id);
 assert.equal(source.groups.find(group=>group.id==='2026-12-14').title,'14 Aralık 2026 fotoğrafı');
 assert.ok(catalog.readingGuides.overrides[resolve('kilicinovasyonyonetimi')]?.companions?.some(entry=>entry.id===resolve('kilicyeniurun')));
});
