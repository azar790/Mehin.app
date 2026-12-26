import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS,BANKS,BANK_COUNT,calculate,matches,selectTest } from '../src/questions.js';
test('Thousands of unique unambiguous questions, only permitted operations and values',()=>{
 assert.ok(BANK_COUNT>10000);
 for(const level of LEVELS){
  const bank=BANKS[level.id];
  assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
  for(const q of bank){
   assert.ok(q.explanation);
   for(const token of q.equation){
    if(typeof token==='number')assert.ok(token>=0&&token<=level.limit);
    if(['+','−','×','÷'].includes(token))assert.ok(level.ops.includes(token));
   }
   if(q.kind==='operator'){
    const valid=level.ops.filter(op=>matches(calculate(q.a,op,q.b),q.relation,q.c));
    assert.deepEqual(valid,[q.answer]);
    assert.ok(level.ops.every(op=>Number.isInteger(calculate(q.a,op,q.b))));
    assert.ok(calculate(q.a,q.answer,q.b)>=0&&calculate(q.a,q.answer,q.b)<=level.limit);
   }else if(q.kind==='relation'){
    assert.ok(matches(q.a,q.answer,q.b));
   }else{
    const [a,op,b,,c]=q.equation.map(t=>t==='?'?q.answer:t);
    assert.equal(calculate(Number(a),op,Number(b)),Number(c));
    assert.ok(Number(q.answer)>=0&&Number(q.answer)<=level.limit);
   }
  }
 }
});
test('Balanced ten-question rounds, no leaked operations or repeat questions; equality is rare',()=>{
 for(const l of LEVELS){
  let recent=[], equal=0,greater=0,less=0;
  for(let round=0;round<100;round++){
   const qs=selectTest(l.id,recent);
   assert.equal(qs.length,10);
   assert.equal(new Set(qs.map(q=>q.id)).size,10);
   assert.equal(new Set(qs.map(q=>q.equation.join(' '))).size,10);
   assert.ok(!qs.some(q=>recent.includes(q.id)));
   const types=qs.map(q=>q.type);
   for(const required of ['add','subtract','greater','less','compare'])assert.ok(types.includes(required));
   assert.equal(types.filter(t=>['greater','less','equal'].includes(t)).length,3);
   assert.ok(new Set(types.filter(t=>t.startsWith('missing'))).size>=2);
   if(l.id==='hard'){assert.ok(types.includes('multiply'));assert.ok(types.includes('divide'));}
   else assert.ok(!types.some(t=>['multiply','divide','missingMul','missingDiv'].includes(t)));
   assert.ok(qs.filter(q=>q.type==='equal'||q.type==='compare'&&q.answer==='=').length<=1);
   for(const q of qs){
    equal+=Number(q.type==='equal');greater+=Number(q.type==='greater');less+=Number(q.type==='less');
    assert.ok(q.choices.includes(q.answer));
    assert.equal(q.choices.length,q.kind==='relation'?3:q.kind==='operator'?l.ops.length:4);
    assert.equal(new Set(q.choices).size,q.choices.length);
    if(q.kind==='operator')assert.deepEqual(new Set(q.choices),new Set(l.ops));
    if(q.kind==='number')for(const choice of q.choices)assert.ok(Number(choice)>=0&&Number(choice)<=l.limit);
   }
   recent=[...recent,...qs.map(q=>q.id)].slice(-350);
  }
  assert.ok(greater>equal*3&&less>equal*3);
 }
});

test('All 5, 10 and 20 question lengths and no repeated formats in the same round',()=>{
 for(const l of LEVELS)for(const count of [5,10,20]){
  let recent=[];
  for(let round=0;round<20;round++){
   const qs=selectTest(l.id,recent,Math.random,count);
   assert.equal(qs.length,count);
   assert.equal(new Set(qs.map(q=>q.id)).size,count);
   assert.ok(!qs.some(q=>recent.includes(q.id)));
   assert.ok(qs.some(q=>q.kind==='number')&&qs.some(q=>q.kind==='operator')&&qs.some(q=>q.kind==='relation'));
   assert.ok(qs.some(q=>q.type.startsWith('missing')));
   if(l.id==='hard')assert.ok(qs.some(q=>q.type==='multiply'||q.type==='divide'));
   assert.ok(qs.filter(q=>q.type==='equal'||q.type==='compare'&&q.answer==='=').length<=Math.ceil(count/10));
   recent=[...recent,...qs.map(q=>q.id)].slice(-350);
  }
 }
});
