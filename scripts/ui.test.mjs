import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,matches} from '../src/questions.js';
test('UI test flow: correct and wrong answers, drag, result review, retry, progress persistence',async()=>{
 const handlers={}, docHandlers={}, storage={sound:false,level:'easy'};
 const root={innerHTML:'',addEventListener(n,fn){handlers[n]=fn;}};
 let slot={getBoundingClientRect:()=>({left:20,right:90,top:20,bottom:90}),classList:{toggle(){},remove(){}}};
 const ghost={style:{},remove(){}};
 globalThis.document={querySelector(sel){return sel==='#root'?root:sel==='#answer-slot'?slot:null;},addEventListener(n,fn){docHandlers[n]=fn;},createElement(){return ghost;},body:{append(){}},activeElement:null};
 globalThis.localStorage={getItem:()=>JSON.stringify(storage),setItem(k,v){Object.assign(storage,JSON.parse(v));}};
 globalThis.requestAnimationFrame=fn=>fn();
 await import('../src/main.js');
 const click=(dataset)=>handlers.click({target:{closest:()=>({dataset,disabled:false})}});
 const unescape=s=>s.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
 function current(){
  const eq=unescape(root.innerHTML.match(/class="equation" aria-label="([^"]+)"/)[1]).split(' ');
  const choices=[...root.innerHTML.matchAll(/data-answer="([^"]+)"/g)].map(m=>unescape(m[1]));
  let answer;
  if(eq.length===3)answer=choices.find(c=>matches(Number(eq[0]),c,Number(eq[2])));
  else answer=choices.find(c=>{const [a,op,b,rel,v]=eq.map(t=>t==='?'?c:t);return matches(calculate(Number(a),op,Number(b)),rel,Number(v));});
  assert.ok(answer);
  return {eq,choices,answer};
 }
 let dragged=false;
 for(let i=0;i<10;i++){
  const {eq,choices,answer}=current(),selection=i===2?choices.find(c=>c!==answer):answer;
  if(eq[1]==='?'&&!dragged){
   const tile={dataset:{answer:selection},setPointerCapture(){},classList:{add(){},remove(){}}};
   handlers.pointerdown({target:{closest:()=>tile},button:0,pointerId:1,clientX:200,clientY:200});
   handlers.pointermove({pointerId:1,clientX:50,clientY:50});
   handlers.pointerup({pointerId:1,clientX:50,clientY:50});
   assert.ok(unescape(root.innerHTML).includes('Cavab yeri: '+selection));
   await new Promise(r=>setTimeout(r,100));
   dragged=true;
  }else click({answer:selection});
  click({action:'check'});
  assert.ok(root.innerHTML.includes(i===2?'feedback is-wrong':'feedback is-correct'));
  click({action:'next'});
 }
 assert.ok(dragged);
 assert.match(root.innerHTML,/Təbriklər, Mehin!/);
 assert.equal((root.innerHTML.match(/class="review-item /g)||[]).length,10);
 assert.equal((root.innerHTML.match(/class="review-item review-wrong/g)||[]).length,1);
 assert.equal(storage.best,9);
 click({action:'new'});
 for(let i=0;i<10;i++){
  const {choices,answer}=current();
  click({answer:choices.find(c=>c!==answer)});click({action:'check'});click({action:'next'});
 }
 assert.match(root.innerHTML,/Yenidən cəhd et, Mehin!/);
 assert.equal((root.innerHTML.match(/class="review-item review-wrong/g)||[]).length,10);
 assert.equal(storage.completed,2);
 assert.equal(storage.best,9);
 click({level:'hard'});
 assert.equal(storage.level,'hard');
 assert.match(root.innerHTML,/data-level="hard" aria-pressed="true"/);
});
