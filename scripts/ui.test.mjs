import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,matches} from '../src/questions.js';
test('UI test flow: correct and wrong answers, drag, result review, retry, progress persistence',async()=>{
 const handlers={}, docHandlers={}, storage={sound:false,level:'easy'};
 const root={innerHTML:'',addEventListener(n,fn){handlers[n]=fn;}};
 let slot={getBoundingClientRect:()=>({left:20,right:90,top:20,bottom:90}),classList:{toggle(){},remove(){}}};
 const ghost={style:{},remove(){}};
 globalThis.document={documentElement:{dataset:{}},querySelector(sel){return sel==='#root'?root:sel==='#answer-slot'?slot:null;},addEventListener(n,fn){docHandlers[n]=fn;},createElement(){return ghost;},body:{append(){}},activeElement:null};
 globalThis.localStorage={getItem:()=>JSON.stringify(storage),setItem(k,v){Object.assign(storage,JSON.parse(v));}};
 globalThis.requestAnimationFrame=fn=>fn();
 await import('../src/main.js');
 const click=(dataset)=>handlers.click({target:{closest:()=>({dataset,disabled:false})}});
 click({action:'theme'});
 assert.equal(storage.theme,'dark');
 assert.equal(document.documentElement.dataset.theme,'dark');
 click({action:'theme'});
 assert.equal(storage.theme,'light');
 assert.match(root.innerHTML,/Riyaziyyatı kəşf edək/);
 assert.doesNotMatch(root.innerHTML,/class="equation"/);
 click({count:'10'});
 click({action:'start'});
 assert.equal(document.documentElement.dataset.screen,'exam');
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
 let dragged=false,numberDragged=false;
 for(let i=0;i<10;i++){
  const {eq,choices,answer}=current(),selection=i===2?choices.find(c=>c!==answer):answer;
  if((eq[1]==='?'&&!dragged)||(eq[1]!=='?'&&!numberDragged)){
   const tile={dataset:{answer:selection},setPointerCapture(){},classList:{add(){},remove(){}}};
   handlers.pointerdown({target:{closest:()=>tile},button:0,pointerId:1,clientX:200,clientY:200});
   handlers.pointermove({pointerId:1,clientX:50,clientY:50});
   handlers.pointerup({pointerId:1,clientX:50,clientY:50});
   assert.ok(unescape(root.innerHTML).includes('Cavab yeri: '+selection));
   await new Promise(r=>setTimeout(r,100));
   if(eq[1]==='?')dragged=true;else numberDragged=true;
  }else click({answer:selection});
  click({action:'check'});
  if(i<9){
   assert.match(root.innerHTML,new RegExp('Sual '+(i+2)+'</span>'));
   assert.doesNotMatch(root.innerHTML,/feedback is-|progress-dot (?:correct|wrong)|score-pair|review-list/);
   assert.equal((root.innerHTML.match(/progress-dot completed/g)||[]).length,i+1);
  }
 }
 assert.ok(dragged&&numberDragged);
 assert.match(root.innerHTML,/Təbriklər, Mehin!/);
 assert.equal((root.innerHTML.match(/class="review-item /g)||[]).length,1);
 assert.equal((root.innerHTML.match(/class="review-item review-wrong/g)||[]).length,1);
 assert.match(root.innerHTML,/data-action="speak-review"/);
 click({action:'review-prev'});click({action:'review-prev'});
 for(let i=0;i<10;i++){
  assert.equal((root.innerHTML.match(/class="review-item review-wrong/g)||[]).length,i===2?1:0);
  if(i<9)click({action:'review-next'});
 }
 assert.equal(storage.bestByCount[10],9);
 click({action:'new'});
 click({count:'5'});click({action:'start'});
 for(let i=0;i<5;i++){
  const {choices,answer}=current();
  click({answer:choices.find(c=>c!==answer)});click({action:'check'});
 }
 assert.match(root.innerHTML,/Bir daha yoxlayaq, Mehin!/);
 assert.equal((root.innerHTML.match(/class="review-item review-wrong/g)||[]).length,1);
 assert.match(root.innerHTML,/data-action="speak-review"/);
 assert.equal(storage.completed,2);
 assert.equal(storage.bestByCount[10],9);
 click({action:'new'});click({level:'hard'});click({count:'20'});
 assert.equal(storage.level,'hard');
 assert.match(root.innerHTML,/data-level="hard" aria-pressed="true"/);
 assert.match(root.innerHTML,/data-count="20" aria-pressed="true"/);
 click({action:'start'});
 assert.match(root.innerHTML,/counter-total"> \/ 20/);
 assert.equal((root.innerHTML.match(/class="progress-dot/g)||[]).length,20);
 click({action:'exit'});
 assert.match(root.innerHTML,/İmtahandan çıxmaq istəyirsən/);
 click({action:'cancel-restart'});
 assert.equal(document.documentElement.dataset.screen,'exam');
 for(let i=0;i<20;i++){
  const {answer}=current();click({answer});click({action:'check'});
 }
 assert.match(root.innerHTML,/Təbriklər, Mehin!/);
 assert.match(root.innerHTML,/20<\/strong><span>\/ 20/);
 assert.equal((root.innerHTML.match(/class="review-item /g)||[]).length,1);
 assert.equal(storage.bestByCount[20],20);
 click({action:'new'});click({action:'start'});click({action:'exit'});click({action:'confirm-restart'});
 assert.equal(document.documentElement.dataset.screen,'setup');
});
