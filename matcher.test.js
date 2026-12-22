const assert = require('node:assert/strict');
const test = require('node:test');
const {compare,suggest,index,contains} = require('./matcher.js');

test('technical terms and punctuation', () => {
  const terms = suggest('C++, C#, C, .NET, Node.js and SQL.');
  assert.deepEqual(terms,['c++','c#','c','.net','node.js','sql']);
  assert.deepEqual(compare('C++ NodeJS MySQL',terms).found,['c++','node.js']);
});
test('frequency, deduplication and rounding', () => {
  const terms = suggest('Excel Revit Revit BIM');
  assert.deepEqual(terms,['revit','excel','bim']);
  assert.equal(compare('BIM BIM',[...terms,'bim']).score,33);
});
test('no terms', () => assert.equal(compare('Test',suggest('the and 123')).score,null));
test('phrases', () => {
  assert.ok(contains(index('Power-BI'),'power bi'));
  assert.equal(compare('Power and BI',['power bi']).score,0);
});
test('limit and Unicode', () => {
  assert.equal(suggest(Array.from({length:50},(_,i) => 'term'+i).join(' ')).length,40);
  assert.equal(compare('Énergie',suggest('énergie')).score,100);
});
