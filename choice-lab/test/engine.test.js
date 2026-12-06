import test from 'node:test';
import assert from 'node:assert/strict';
import {score,sensitivity,leaders} from '../dist/engine.js';
const d={criteria:[{id:'a',name:'價錢',dir:'min',weight:45,limit:100},{id:'b',name:'品質',dir:'max',weight:55,limit:''}],options:[{id:'x',name:'低價',values:{a:40,b:3}},{id:'y',name:'高分',values:{a:90,b:8}},{id:'z',name:'超支',values:{a:101,b:10}},{id:'p',name:'不確定',values:{a:20,b:''}}]};
test('hard constraints and unknowns stay out of ranking',()=>{let r=score(d);assert.deepEqual(r.rejected.map(x=>x.id),['z']);assert.deepEqual(r.pending.map(x=>x.id),['p']);assert.deepEqual(leaders(r.ranked),['y']);});
test('changing weight flips leader',()=>{assert.deepEqual(leaders(score(d,{a:70}).ranked),['x']);assert.deepEqual(sensitivity(d,'a').map(x=>x.names),[['高分'],['高分','低價'],['低價']]);});
test('zero weights produce no winner',()=>{let r=score(d,{a:0,b:0});assert.equal(r.ranked[0].score,null);assert.deepEqual(leaders(r.ranked),[]);});
test('equal values and boundary are treated fairly',()=>{let e={criteria:[d.criteria[0]],options:[{id:'i',name:'一',values:{a:100}},{id:'j',name:'二',values:{a:100}}]};assert.deepEqual(leaders(score(e).ranked),['i','j']);assert.equal(score(e).ranked[0].score,100);});
