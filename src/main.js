import { LEVELS, TYPES, BANK_COUNT, QUESTION_COUNTS, selectTest, completedEquation, calculate } from './questions.js';
import { playCue } from './sound.js';

const root=document.querySelector('#root');
const STORAGE='mehin-math-v2';
function readSave() {
  try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch { return {}; }
}
function writeSave() {
  try { localStorage.setItem(STORAGE,JSON.stringify(saved)); } catch { /* private browsing */ }
}
const initial=readSave();
const saved={
  sound:initial.sound!==false,
  theme:initial.theme==='dark'||initial.theme==='light'?initial.theme:(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'),
  level:LEVELS.some(l=>l.id===initial.level)?initial.level:'easy',
  recent:Array.isArray(initial.recent)?initial.recent.filter(v=>typeof v==='string').slice(-350):[],
  count:QUESTION_COUNTS.includes(initial.count)?initial.count:10,
  bestByCount:Object.fromEntries(QUESTION_COUNTS.map(n=>[n,Math.max(0,Math.min(n,Number(initial.bestByCount?.[n]??(n===10?initial.best:0))||0))])),
  completed:Number.isFinite(initial.completed)?Math.max(0,initial.completed):0,
};
let state={screen:'setup',level:saved.level,count:saved.count,questions:[],answers:[],index:0,choice:null,checked:false,result:false,confirm:false};
let drag=null, suppressClick=false;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  volume:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>',
  mute:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6m0-6-6 6"/>',
  moon:'<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 6.5M20 4v7h-7"/>',
  star:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L2.8 9.7l6.4-.9L12 3Z"/>',
  trophy:'<path d="M8 21h8m-4-4v4M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  book:'<path d="M4 5h6a2 2 0 0 1 2 2v14a3 3 0 0 0-3-3H4zM20 5h-6a2 2 0 0 0-2 2v14a3 3 0 0 1 3-3h5z"/>',
  bulb:'<path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
};
function icon(name,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'}
const countCorrect=()=>state.answers.filter(a=>a.correct).length;
const success=()=>countCorrect()/state.count>=0.8;
const formatNum=n=>new Intl.NumberFormat('az-AZ').format(n);
const firstFocus=(sel)=>requestAnimationFrame(()=>document.querySelector(sel)?.focus({preventScroll:true}));
function showSetup() {
  state={screen:'setup',level:saved.level,count:saved.count,questions:[],answers:[],index:0,choice:null,checked:false,result:false,confirm:false};
  render();globalThis.scrollTo?.(0,0);firstFocus('.setup-title');
}
function newTest(){
  const {level,count}=state;
  state={screen:'exam',level,count,questions:selectTest(level,saved.recent,Math.random,count),answers:[],index:0,choice:null,checked:false,result:false,confirm:false};
  saved.level=level;saved.count=count;
  saved.recent=[...saved.recent,...state.questions.map(q=>q.id)].slice(-350);
  writeSave();render();globalThis.scrollTo?.(0,0);firstFocus('.question-title');
}
function selectAnswer(value,focus=false){
  if(state.screen!=='exam'||state.checked||state.confirm)return;
  const q=state.questions[state.index];
  if(!q.choices.includes(value))return;
  state.choice=value;render();
  if(focus)firstFocus('.choice.selected');
}
function checkAnswer(){
  if(state.screen!=='exam'||state.choice===null||state.checked||state.confirm)return;
  const q=state.questions[state.index],correct=state.choice===q.answer;
  state.answers.push({question:q,choice:state.choice,correct});
  state.checked=true;
  if(state.index===state.questions.length-1){
    state.result=true;state.screen='result';
    saved.completed++;
    saved.bestByCount[state.count]=Math.max(saved.bestByCount[state.count],countCorrect());
    writeSave();
    playCue(success()?'success':'retry',saved.sound);
    render();globalThis.scrollTo?.(0,0);firstFocus('.result-title');
  }else{
    state.index++;state.choice=null;state.checked=false;
    render();firstFocus('.question-title');
  }
}
function header(){
  return '<header class="topbar"><div class="topbar-inner"><div class="brand"><span class="brand-mark" aria-hidden="true">M<span>✦</span></span><div class="brand-text">Mehin<span>.</span><small>Riyaziyyat</small></div></div><div class="top-actions"><span class="bank-count">'+icon('grid',17)+' <strong>'+formatNum(BANK_COUNT)+'</strong> misal</span><button type="button" class="theme-button" data-action="theme" aria-pressed="'+(saved.theme==='dark')+'" aria-label="'+(saved.theme==='dark'?'İşıqlı rejimi aç':'Qaranlıq rejimi aç')+'" title="'+(saved.theme==='dark'?'İşıqlı rejim':'Qaranlıq rejim')+'">'+icon(saved.theme==='dark'?'sun':'moon',20)+'</button><button type="button" class="sound-button" data-action="sound" aria-pressed="'+saved.sound+'" aria-label="Səs '+(saved.sound?'açıqdır, söndür':'bağlıdır, aç')+'">'+icon(saved.sound?'volume':'mute',20)+' <span>Səs '+(saved.sound?'açıq':'bağlı')+'</span></button></div></div></header>';
}
function progressDots(){
  return state.questions.map((q,i)=>{
    const answer=state.answers[i], active=!state.result&&i===state.index;
    const revealed=state.result&&answer;
    const label='Sual '+(i+1)+(answer?(revealed?(answer.correct?', düzgün':', səhv'):', cavablandırılıb'):active?', cari':'');
    const cl=answer?(revealed?(answer.correct?' correct':' wrong'):' completed'):active?' active':'';
    return '<div class="progress-dot'+cl+'" title="'+label+'" aria-label="'+label+'" '+(active?'aria-current="step"':'')+'>'+(answer?icon(revealed&&!answer.correct?'close':'check',18):i+1)+'</div>';
  }).join('');
}
function levelName(){return LEVELS.find(l=>l.id===state.level).title;}
function setupCard(){
  const descriptions=['20-yə qədər ədədlər','İkirəqəmli ədədlər','İkirəqəmli ədədlər'];
  return '<main class="setup-page"><div class="setup-intro"><p class="eyebrow">SALAM, MEHİN! <span aria-hidden="true">✦</span></p><h1 class="setup-title" tabindex="-1">Riyaziyyatı kəşf edək<span>!</span></h1><p>Öz imtahanını seç, biliklərini sına və hər gün bir az daha inkişaf et.</p></div><section class="setup-card question-card"><div class="setup-section"><div class="setup-section-title"><span class="side-icon lavender">'+icon('book')+'</span><div><h2>Çətinlik səviyyəsi</h2><p>Özünə uyğun səviyyəni seç.</p></div></div><div class="setup-levels" role="group" aria-label="Çətinlik səviyyəsi">'+LEVELS.map((l,i)=>'<button type="button" class="setup-level'+(state.level===l.id?' chosen':'')+'" data-level="'+l.id+'" aria-pressed="'+(state.level===l.id)+'"><span class="setup-level-top"><span class="level-bars level-'+i+'"><i></i><i></i><i></i></span><span class="level-radio">'+(state.level===l.id?icon('check',14):'')+'</span></span><strong>'+l.title+'</strong><span class="setup-level-desc">'+descriptions[i]+'</span><span class="operation-tags">'+l.ops.map(op=>'<span>'+esc(op)+'</span>').join('')+'</span></button>').join('')+'</div></div><div class="setup-section count-section"><div class="setup-section-title"><span class="side-icon mint">'+icon('grid')+'</span><div><h2>Sual sayı</h2><p>Neçə misal həll etmək istəyirsən?</p></div></div><div class="count-options" role="group" aria-label="Sual sayı">'+QUESTION_COUNTS.map(n=>'<button type="button" class="count-option'+(state.count===n?' chosen':'')+'" data-count="'+n+'" aria-pressed="'+(state.count===n)+'"><strong>'+n+'</strong><span>sual</span><span class="level-radio">'+(state.count===n?icon('check',14):'')+'</span></button>').join('')+'</div></div><div class="setup-start"><div class="setup-summary"><strong>'+levelName()+' səviyyə · '+state.count+' sual</strong><span>'+icon('lock',15)+' Nəticələr yalnız imtahanın sonunda açıqlanacaq.</span></div><button type="button" class="primary-button start-button" data-action="start">İmtahana başla '+icon('arrow',22)+'</button></div></section><section class="setup-record side-card"><span class="side-icon amber">'+icon('trophy')+'</span><div><h2>Ən yaxşı nəticən</h2><p>'+saved.completed+' tamamlanmış imtahan</p></div><div class="record-score"><strong>'+saved.bestByCount[state.count]+'</strong><span> / '+state.count+'</span></div></section><footer class="site-footer"><span>Mehin<span class="brand-period">.</span> · Hər gün bir az daha yaxşı!</span><span>80% və daha yüksək nəticə uğurludur.</span></footer></main>';
}
function examCard(){
  return '<main class="exam-page"><div class="exam-toolbar"><div class="exam-label"><span class="exam-level">'+levelName()+' səviyyə</span><span class="exam-meta">'+state.count+' sual</span></div><button type="button" class="secondary-button exit-button" data-action="exit">'+icon('close',17)+' İmtahandan çıx</button></div>'+questionCard()+'</main>';
}
function wrongExplanation(q,choice) {
  if(q.kind==='operator'){
    const result=calculate(q.a,choice,q.b);
    return Number.isFinite(result)
      ? 'Sənin seçimin: '+q.a+' '+choice+' '+q.b+' = '+result+'. '+result+' '+q.relation+' '+q.c+' doğru deyil.'
      : 'Sənin seçimin tam ədəd nəticəsi vermir.';
  }
  return 'Sənin cavabın: '+choice+'. Doğru cavab: '+q.answer+'.';
}
function equation(q){
  let selected=state.choice!==null;
  return '<div class="equation" aria-label="'+esc(q.equation.join(' '))+'">'+q.equation.map(token=>{
    if(token==='?'){
      const display=selected?state.choice:'?';
      const status=state.checked?(state.choice===q.answer?'right':'wrong'):selected?'filled':'';
      return '<span class="answer-slot '+(q.kind!=='number'?'circle':'number-slot')+' '+status+'" id="answer-slot" aria-label="Cavab yeri: '+esc(display)+'">'+esc(display)+'</span>';
    }
    return '<span class="'+(typeof token==='number'?'number':'math-symbol')+'">'+esc(token)+'</span>';
  }).join('')+'</div>';
}
function questionCard(){
  const q=state.questions[state.index],type=TYPES[q.type],total=state.count,done=state.answers.length;
  const desc=q.kind==='operator'?'Əməli dairəyə sürüşdür və ya toxunaraq seç.':q.kind==='relation'?'Müqayisə işarəsini dairəyə sürüşdür və ya seç.':q.type.startsWith('missing')?'Naməlum ədədi boş xanaya sürüşdür və ya seç.':'Cavabı boş xanaya sürüşdür və ya toxunaraq seç.';
  const buttonLabel=state.index===total-1?'İmtahanı bitir':'Cavabı təsdiqlə';
  return '<section class="question-card exam-card"><div class="exam-progress"><div class="card-top"><div class="question-counter"><span class="counter-current">Sual '+(state.index+1)+'</span><span class="counter-total"> / '+total+'</span></div><div class="topic-tag"><span>'+esc(type.icon)+'</span>'+type.label+'</div></div><div class="question-progress" aria-label="'+done+' sual cavablandırılıb"><div style="width:'+(done/total*100)+'%"></div></div><div class="dots exam-dots count-'+total+'" style="--dot-count:'+total+'" aria-label="Sualların vəziyyəti">'+progressDots()+'</div></div><div class="question-content"><div class="question-prompt"><h1 class="question-title" tabindex="-1">'+(q.kind==='operator'?'Düzgün əməli tap':q.kind==='relation'?'Hansı işarə doğrudur?':q.type.startsWith('missing')?'Naməlum ədədi tap':'Cavabı tap')+'</h1><p class="question-subtitle">'+desc+'</p><div class="equation-panel '+(q.kind!=='number'?'operator-panel':'')+'">'+equation(q)+'</div></div><div class="answer-area"><div class="choices '+(q.kind!=='number'?'symbol-choices':'')+'" style="--choice-count:'+q.choices.length+'" role="group" aria-label="Cavab seçimləri">'+q.choices.map((choice,i)=>'<button type="button" class="choice'+(state.choice===choice?' selected':'')+'" data-answer="'+esc(choice)+'" aria-pressed="'+(state.choice===choice)+'" aria-label="Cavab '+esc(choice)+'"><span>'+esc(choice)+'</span><span class="key-hint">'+(i+1)+'</span></button>').join('')+'</div><p class="keyboard-tip">Klaviaturadan 1–'+q.choices.length+' düymələri ilə də seçə bilərsən.</p></div></div><div class="question-footer"><span class="footer-note">'+icon('lock',16)+' Nəticələr sonda göstəriləcək.</span><button type="button" class="primary-button" data-action="check" '+(state.choice===null?'disabled':'')+'>'+buttonLabel+' '+icon('arrow',21)+'</button></div></section>';
}
function resultCard(){
  const total=state.count,correct=countCorrect(),won=success(),percent=Math.round(correct/total*100);
  return '<section class="question-card result-card"><div class="result-banner '+(won?'won':'retry')+'"><div class="result-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div><div class="result-medal">'+icon(won?'trophy':'star',51)+'</div><h1 class="result-title" tabindex="-1">'+(won?'Təbriklər, Mehin!':'Yenidən cəhd et, Mehin!')+'</h1><p>'+(won?'Əla iş gördün! Riyaziyyatda bir addım da irəlilədin.':'Səhvlər öyrənməyin bir hissəsidir. İzahları oxu və bir daha sına.')+'</p><div class="result-score"><strong>'+correct+'</strong><span>/ '+total+'</span><span class="percent">'+percent+'%</span></div><div class="result-bar"><span style="width:'+percent+'%"></span></div></div><div class="review-header"><div><h2>Cavabların</h2><p>Hər misalın həlli və izahı.</p></div><span class="review-count">'+correct+' düzgün · '+(total-correct)+' səhv</span></div><div class="review-list">'+state.answers.map((a,i)=>'<article class="review-item '+(a.correct?'review-correct':'review-wrong')+'"><span class="review-number">'+(i+1)+'</span><div class="review-body"><div class="review-equation">'+esc(completedEquation(a.question))+'</div>'+(!a.correct?'<div class="review-your-answer">Sənin cavabın: '+esc(a.choice)+' · Doğru: '+esc(a.question.answer)+'</div>':'')+'<p>'+(!a.correct&&a.question.kind==='operator'?esc(wrongExplanation(a.question,a.choice))+' ':'')+esc(a.question.explanation)+'</p></div><span class="review-status" aria-label="'+(a.correct?'Düzgün':'Səhv')+'">'+icon(a.correct?'check':'close',18)+'</span></article>').join('')+'</div><div class="question-footer"><button type="button" class="primary-button full" data-action="new">'+icon('refresh',21)+' Yeni imtahan seç</button></div></section>';
}
function confirmation(){
  return state.confirm?'<div class="modal-backdrop"><section class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-title"><div class="side-icon lavender">'+icon('refresh',23)+'</div><h2 id="modal-title">İmtahandan çıxmaq istəyirsən?</h2><p>Bu imtahandakı cavabların saxlanılmayacaq.</p><div class="modal-actions"><button type="button" class="secondary-button" data-action="cancel-restart">Davam et</button><button type="button" class="primary-button" data-action="confirm-restart">İmtahandan çıx</button></div></section></div>':'';
}
function render(){
  document.documentElement.dataset.theme=saved.theme;
  document.documentElement.dataset.screen=state.screen;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',saved.theme==='dark'?'#14131d':'#f7f8f5');
  root.innerHTML=header()+(state.screen==='setup'?setupCard():state.screen==='exam'?examCard():'<main class="result-page"><div class="result-top"><button type="button" class="secondary-button" data-action="new">'+icon('refresh',18)+' Yeni imtahan</button><span>'+levelName()+' · '+state.count+' sual</span></div>'+resultCard()+'</main>')+confirmation();
}
root.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn||btn.disabled) return;
  if(state.confirm&&!['cancel-restart','confirm-restart'].includes(btn.dataset.action))return;
  if(btn.dataset.answer!==undefined){
    if(suppressClick){suppressClick=false;return;}
    selectAnswer(btn.dataset.answer,true);return;
  }
  if(btn.dataset.level&&state.screen==='setup'){
    state.level=btn.dataset.level;saved.level=state.level;writeSave();render();firstFocus('[data-level="'+state.level+'"]');return;
  }
  if(btn.dataset.count&&state.screen==='setup'){
    state.count=Number(btn.dataset.count);saved.count=state.count;writeSave();render();firstFocus('[data-count="'+state.count+'"]');return;
  }
  switch(btn.dataset.action){
    case 'theme': saved.theme=saved.theme==='dark'?'light':'dark';writeSave();render();firstFocus('[data-action="theme"]');break;
    case 'sound': saved.sound=!saved.sound;writeSave();render();firstFocus('[data-action="sound"]');break;
    case 'check': checkAnswer();break;
    case 'start': if(state.screen==='setup')newTest();break;
    case 'new': showSetup();break;
    case 'exit': if(state.screen==='exam'){state.confirm=true;render();firstFocus('[data-action="cancel-restart"]');}break;
    case 'cancel-restart': state.confirm=false;render();firstFocus('[data-action="exit"]');break;
    case 'confirm-restart': showSetup();break;
  }
});
document.addEventListener('keydown',event=>{
  if(state.confirm){
    if(event.key==='Escape'){state.confirm=false;render();firstFocus('[data-action="exit"]');}
    if(event.key==='Tab'){
      event.preventDefault();
      const buttons=[...document.querySelectorAll('.modal button')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
    }
    return;
  }
  if(state.screen!=='exam')return;
  if(/^[1-4]$/.test(event.key)&&!state.checked){
    const choice=state.questions[state.index].choices[Number(event.key)-1];
    if(choice!==undefined){event.preventDefault();selectAnswer(choice,true);}
  }
  if(event.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){
    event.preventDefault();checkAnswer();
  }
});
// Pointer-driven drag supports mouse, pen and touch without requiring HTML drag-and-drop.
root.addEventListener('pointerdown',event=>{
  const tile=event.target.closest('.choice');
  if(!tile||state.screen!=='exam'||state.confirm||state.checked||event.button!==0)return;
  drag={pointer:event.pointerId,tile,value:tile.dataset.answer,x:event.clientX,y:event.clientY,active:false,ghost:null};
  tile.setPointerCapture(event.pointerId);
});
root.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.pointer)return;
  if(!drag.active&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>9){
    drag.active=true;drag.tile.classList.add('drag-origin');
    drag.ghost=document.createElement('div');drag.ghost.className='drag-ghost'+(state.questions[state.index].kind==='number'?' number-ghost':'');drag.ghost.textContent=drag.value;document.body.append(drag.ghost);
  }
  if(!drag.active)return;
  drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';
  const slot=document.querySelector('#answer-slot');if(!slot)return;const rect=slot.getBoundingClientRect();
  slot.classList.toggle('drag-over',event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom);
});
function endDrag(event,cancel=false){
  if(!drag||event.pointerId!==drag.pointer)return;
  const original=drag;drag=null;
  original.ghost?.remove();original.tile.classList.remove('drag-origin');
  const slot=document.querySelector('#answer-slot');
  slot?.classList.remove('drag-over');
  if(!original.active)return;
  suppressClick=true;setTimeout(()=>{suppressClick=false;},80);
  if(!cancel&&slot){
    const r=slot.getBoundingClientRect();
    if(event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom)selectAnswer(original.value);
  }
}
root.addEventListener('pointerup',event=>endDrag(event));
root.addEventListener('pointercancel',event=>endDrag(event,true));
showSetup();
