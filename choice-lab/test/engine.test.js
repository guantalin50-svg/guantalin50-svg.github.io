import test from 'node:test';
import assert from 'node:assert/strict';
import {score,sensitivity,sensitivityDetails,leaders} from '../dist/engine.js';
const d={criteria:[{id:'a',name:'Cost',dir:'min',weight:45,limit:100},{id:'b',name:'Quality',dir:'max',weight:55,limit:''}],options:[{id:'x',name:'Budget option',values:{a:40,b:3}},{id:'y',name:'Premium option',values:{a:90,b:8}},{id:'z',name:'Over budget',values:{a:101,b:10}},{id:'p',name:'Unknown',values:{a:20,b:''}}]};
test('hard constraints and unknowns stay out of ranking',()=>{let r=score(d);assert.deepEqual(r.rejected.map(x=>x.id),['z']);assert.deepEqual(r.pending.map(x=>x.id),['p']);assert.deepEqual(leaders(r.ranked),['y']);});
test('changing weight flips leader',()=>{assert.deepEqual(leaders(score(d,{a:70}).ranked),['x']);assert.deepEqual(sensitivity(d,'a').map(x=>x.names),[['Premium option'],['Premium option','Budget option'],['Budget option']]);});
test('zero weights produce no winner',()=>{let r=score(d,{a:0,b:0});assert.equal(r.ranked[0].score,null);assert.deepEqual(leaders(r.ranked),[]);});
test('equal values and boundary are treated fairly',()=>{let e={criteria:[d.criteria[0]],options:[{id:'i',name:'One',values:{a:100}},{id:'j',name:'Two',values:{a:100}}]};assert.deepEqual(leaders(score(e).ranked),['i','j']);assert.equal(score(e).ranked[0].score,100);});

test('a zero-weight criterion cannot silently change the simulated candidate pool',()=>{
 const e={criteria:[
  {id:'cost',name:'Cost',dir:'min',weight:50,limit:''},
  {id:'speed',name:'Speed',dir:'max',weight:0,limit:''}
 ],options:[
  {id:'a',name:'A',values:{cost:10,speed:''}},
  {id:'b',name:'B',values:{cost:11,speed:50}},
  {id:'c',name:'C',values:{cost:20,speed:100}}
 ]};
 assert.deepEqual(leaders(score(e).ranked),['a']);
 assert.deepEqual(sensitivity(e,'speed'),[]);
 assert.deepEqual(sensitivityDetails(e,'speed').missing,['A']);
 // Missing values in a zero-weight criterion other than the swept one do not block the analysis.
 assert.deepEqual(sensitivity(e,'cost').at(-1).names,['A']);
 // Filling the missing value re-enables like-for-like comparison and the genuine crossover.
 e.options[0].values.speed=0;
 const {runs,missing}=sensitivityDetails(e,'speed');
 assert.deepEqual(missing,[]);
 assert.deepEqual(runs[0].names,['A']);
 assert.deepEqual(runs.at(-1).names,['C']);
});
