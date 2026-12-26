import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS,TYPES,BANKS,BANK_COUNT,calculate,matches,selectTest } from '../src/questions.js';
test('Bank has thousands of unique valid exercises across three levels',()=>{
 assert.ok(BANK_COUNT>10000);
 for(const level of LEVELS){
  const bank=BANKS[level.id];
  assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
  for(const q of bank){
   assert.ok(q.explanation);
   if(q.kind==='operator'){
    const valid=['+','−','×','÷'].filter(op=>matches(calculate(q.a,op,q.b),q.relation,q.c));
    assert.deepEqual(valid,[q.answer]);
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
test('Tests always have ten unique questions, all eight formats and valid choices',()=>{
 for(const l of LEVELS){
  let recent=[];
  for(let round=0;round<30;round++){
   const qs=selectTest(l.id,recent);
   assert.equal(qs.length,10);
   assert.equal(new Set(qs.map(q=>q.id)).size,10);
   assert.equal(new Set(qs.map(q=>q.type)).size,Object.keys(TYPES).length);
   for(const q of qs){
    assert.ok(q.choices.includes(q.answer));
    assert.equal(q.choices.length,q.kind==='relation'?3:4);
    assert.equal(new Set(q.choices).size,q.choices.length);
    if(q.kind==='number')for(const choice of q.choices)assert.ok(Number(choice)>=0&&Number(choice)<=l.limit);
   }
   recent=[...recent,...qs.map(q=>q.id)].slice(-350);
  }
 }
});
