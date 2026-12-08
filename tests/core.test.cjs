const assert=require('node:assert/strict');
const fs=require('node:fs');
const C=require('../core.js');
const data=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../data/precincts.geojson')));
const square={type:'Polygon',coordinates:[[[0,0],[10,0],[10,10],[0,10],[0,0]],[[4,4],[6,4],[6,6],[4,6],[4,4]]]};
assert(C.contains([2,2],square));assert(!C.contains([5,5],square));assert(!C.contains([11,5],square));assert(C.contains([0,5],square));
assert(C.contains([21,21],{type:'MultiPolygon',coordinates:[square.coordinates,[[[20,20],[22,20],[22,22],[20,22],[20,20]]]]}));
assert.equal(C.escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
assert.equal(C.phoneHref('419-281-9468'),'tel:+14192819468');assert.equal(C.phoneHref(''),null);
assert.equal(data.features.length,39);assert.equal(new Set(data.features.map(f=>f.id)).size,39);
assert.equal(data.features.filter(f=>f.properties.republican.name).length,39);
assert.equal(data.features.filter(f=>f.properties.democratic.name).length,15);
assert.equal(data.features.filter(f=>f.properties.republican.phone).length,14);
assert.equal(data.features.filter(f=>f.properties.democratic.phone).length,11);
assert.equal(data.features.filter(f=>!f.properties.democratic.name).length,24);
assert.equal(data.features.find(f=>f.id==='SULLIVAN2').properties.democratic.sourceLabel,'Suliivan 2');
for(const f of data.features){
 for(const party of ['republican','democratic']){
  const r=f.properties[party];assert.equal(r.termEnding,'2030');assert(!('address' in r));assert(!('city' in r));assert.equal(r.email,null);
  if(r.phone)assert(C.phoneHref(r.phone));assert.equal(r.status,r.name?'listed':'not_listed');
 }
 for(const polygon of f.geometry.coordinates)for(const ring of polygon){assert(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));}
}
assert.equal(C.locate([-81.69,41.5],data.features).matches.length,0,'Cleveland is outside Ashland');
assert.equal(C.locate([NaN,40],data.features).matches.length,0);
const boundaryFeatures=[{id:'a',geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]}},{id:'b',geometry:{type:'Polygon',coordinates:[[[1,0],[2,0],[2,1],[1,1],[1,0]]]}}];
assert.equal(C.locate([1,.5],boundaryFeatures).matches.length,2);assert(C.locate([1,.5],boundaryFeatures).nearBoundary);
console.log('PASS: geometry (holes, multipart, boundaries, outside county), all 39 joins, 54 members, 25 phones and address-field exclusion.');
