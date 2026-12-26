import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findDuplicates} from 'specimen-duplicate-detector';
const r = (id, overrides={}) => ({id,institutionCode:'DEMO',collectionCode:'ENT',catalogNumber:'007',...overrides});
const ids = rows => findDuplicates(rows).pairs.map(p => p.ids);
test('three rows produce exactly three ordered pairs with evidence and no confirmed value', () => {
 const out = findDuplicates([r('a'),r('b'),r('c')]);
 assert.deepEqual(out, {pairs:[['a','b'],['a','c'],['b','c']].map(ids => ({ids,reasons:['EXACT_CATALOG_KEY'],level:'review'})),issues:[]});
});
test('same number across different institutions or collections does not match', () => {
 assert.deepEqual(ids([r('a'),r('b',{institutionCode:'OTHER'}),r('c',{collectionCode:'OTHER'})]),[]);
});
test('same day and species alone do not match', () => {
 const shared = {eventDate:'2015-02-03',scientificName:'Exemplum fictum'};
 assert.deepEqual(ids([r('a',shared),r('b',{...shared,catalogNumber:'008'})]),[]);
});
test('comparison preserves leading zeros, case, width and nonblank whitespace', () => {
 assert.deepEqual(ids([r('a'),r('b',{catalogNumber:'7'}),r('c',{catalogNumber:'００７'}),r('d',{catalogNumber:' 007'}),r('e',{institutionCode:'demo'})]),[]);
});
test('unrelated keys containing punctuation do not collide', () => {
 const a = r('a',{institutionCode:'DEMO|A',collectionCode:'B'});
 const b = r('b',{institutionCode:'DEMO',collectionCode:'A|B'});
 assert.deepEqual(ids([a,b,{...b,id:'c'}]),[['b','c']]);
});
test('each missing component excludes row, good later rows still match', () => {
 const out=findDuplicates([r('a',{institutionCode:null}),r('b',{collectionCode:' '}),r('c',{catalogNumber:undefined}),r('d'),r('e')]);
 assert.deepEqual(out.pairs.map(p=>p.ids),[['d','e']]);
 assert.deepEqual(out.issues,[{row:1,column:2,field:'institutionCode',code:'MISSING_KEY_PART'},{row:2,column:3,field:'collectionCode',code:'MISSING_KEY_PART'},{row:3,column:4,field:'catalogNumber',code:'MISSING_KEY_PART'}]);
});
test('no ambiguous/missing row ID can enter a pair', () => {
 const out=findDuplicates([r('x'),r('y'),r('x',{catalogNumber:'009'}),r('z'),r('')]);
 assert.deepEqual(out.pairs.map(p=>p.ids),[['y','z']]);
 assert.deepEqual(out.issues.map(i=>[i.row,i.column,i.code]),[[1,1,'DUPLICATE_ROW_ID'],[3,1,'DUPLICATE_ROW_ID'],[5,1,'MISSING_ROW_ID']]);
});
test('wrong outer type throws; empty and singleton inputs have no candidates', () => {
 for(const x of [null,{},'ABC',undefined]) assert.throws(()=>findDuplicates(x),TypeError);
 for(const x of [[],[r('a')]]) assert.deepEqual(findDuplicates(x),{pairs:[],issues:[]});
});
test('wrong row/field types and sparse row do not suppress other diagnostics or valid pairs', () => {
 const out=findDuplicates([null,r('b',{catalogNumber:7}),,r('d'),r('e')]);
 assert.deepEqual(out.issues.map(i=>[i.row,i.column,i.code]),[[1,1,'INVALID_RECORD'],[2,4,'INVALID_FIELD_TYPE'],[3,1,'INVALID_RECORD']]);
 assert.deepEqual(out.pairs.map(p=>p.ids),[['d','e']]);
});
test('input remains unchanged, including ignored metadata; output order repeatable', () => {
 const rows=Object.freeze([Object.freeze(r('z',{extra:Object.freeze({label:'original'})})),Object.freeze(r('a',{catalogNumber:'011'})),Object.freeze(r('y',{catalogNumber:'011'})),Object.freeze(r('b'))]);
 const snapshot=JSON.stringify(rows);
 assert.deepEqual(ids(rows),[['a','y'],['z','b']]);
 assert.deepEqual(findDuplicates(rows),findDuplicates(rows));
 assert.equal(JSON.stringify(rows),snapshot);
});
test('externalID match with conflicting institutions reports both reasons in one pair', () => {
 const out = findDuplicates([
  {id:'A', institutionCode:'M1', collectionCode:'X', catalogNumber:'7', externalID:'demo:42'},
  {id:'B', institutionCode:'M2', collectionCode:'X', catalogNumber:'7', externalID:'demo:42'},
 ]);
 assert.deepEqual(out, {
  pairs: [{ids:['A','B'], reasons:['EXTERNAL_ID_MATCH','INSTITUTION_CONFLICT'], level:'review'}],
  issues: [],
 });
});
test('externalID match with same institution does not flag conflict', () => {
 const out = findDuplicates([
  {id:'A', institutionCode:'M1', collectionCode:'X', catalogNumber:'7', externalID:'demo:42'},
  {id:'B', institutionCode:'M1', collectionCode:'Y', catalogNumber:'8', externalID:'demo:42'},
 ]);
 assert.deepEqual(out.pairs, [{ids:['A','B'], reasons:['EXTERNAL_ID_MATCH'], level:'review'}]);
});
test('matching both catalog triple and externalID emits one deduplicated pair', () => {
 const out = findDuplicates([
  r('A', {externalID:'demo:99'}),
  r('B', {externalID:'demo:99'}),
 ]);
 assert.deepEqual(out.pairs, [{ids:['A','B'], reasons:['EXACT_CATALOG_KEY','EXTERNAL_ID_MATCH'], level:'review'}]);
 assert.deepEqual(out.issues, []);
});
test('missing/blank externalIDs never match each other and wrong type reports column 5', () => {
 const out = findDuplicates([
  r('a', {catalogNumber:'1', externalID:null}),
  r('b', {catalogNumber:'2', externalID:''}),
  r('c', {catalogNumber:'3', externalID:'   '}),
  r('d', {catalogNumber:'4'}),
  r('e', {catalogNumber:'5', externalID:42}),
 ]);
 assert.deepEqual(out.pairs, []);
 assert.deepEqual(out.issues, [{row:5, column:5, field:'externalID', code:'INVALID_FIELD_TYPE'}]);
});
test('externalID preserves leading zeros, case, width, whitespace, and excludes duplicate row IDs', () => {
 const out = findDuplicates([
  r('a', {catalogNumber:'1', externalID:'0042'}),
  r('b', {catalogNumber:'2', externalID:'42'}),
  r('c', {catalogNumber:'3', externalID:'００４２'}),
  r('d', {catalogNumber:'4', externalID:' 0042'}),
  r('dup', {catalogNumber:'5', externalID:'same'}),
  r('dup', {catalogNumber:'6', externalID:'same'}),
  r('ok1', {catalogNumber:'7', externalID:'same'}),
  r('ok2', {catalogNumber:'8', externalID:'same'}),
 ]);
 assert.deepEqual(out.pairs, [{ids:['ok1','ok2'], reasons:['EXTERNAL_ID_MATCH'], level:'review'}]);
 assert.deepEqual(out.issues.map(i => [i.row, i.column, i.code]), [[5,1,'DUPLICATE_ROW_ID'],[6,1,'DUPLICATE_ROW_ID']]);
});
test('deterministic counts for distinct keys and a 50-row concentrated bucket', () => {
 const rows = [];
 for (let i = 0; i < 2000; i++) rows.push({id:'d'+i, institutionCode:'I', collectionCode:'C', catalogNumber:'N'+i});
 for (let i = 0; i < 50; i++) rows.push({id:'b'+i, institutionCode:'B', collectionCode:'C', catalogNumber:'SAME'});
 const out = findDuplicates(rows);
 assert.equal(out.issues.length, 0);
 assert.equal(out.pairs.length, 50 * 49 / 2);
});
