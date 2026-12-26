import { LEVELS, TYPES, BANK_COUNT, BANKS, selectTest, completedEquation, calculate } from './questions.js';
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
  level:LEVELS.some(l=>l.id===initial.level)?initial.level:'easy',
  recent:Array.isArray(initial.recent)?initial.recent.filter(v=>typeof v==='string').slice(-350):[],
  best:Number.isFinite(initial.best)?Math.max(0,Math.min(10,initial.best)):0,
  completed:Number.isFinite(initial.completed)?Math.max(0,initial.completed):0,
};
let state={level:saved.level, questions:[], answers:[], index:0, choice:null, checked:false, result:false, confirm:null};
let drag=null, suppressClick=false;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  volume:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>',
  mute:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6m0-6-6 6"/>',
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
const success=()=>countCorrect()>=8;
const formatNum=n=>new Intl.NumberFormat('az-AZ').format(n);
const firstFocus=(sel)=>requestAnimationFrame(()=>document.querySelector(sel)?.focus({preventScroll:true}));
function newTest(level=state.level) {
  state={level,questions:selectTest(level,saved.recent),answers:[],index:0,choice:null,checked:false,result:false,confirm:null};
  saved.level=level;
  saved.recent=[...saved.recent,...state.questions.map(q=>q.id)].slice(-350);
  writeSave(); render();
}
function requestRestart(level=state.level) {
  if(state.answers.length && !state.result){
    state.confirm={level};
    render(); firstFocus('[data-action="cancel-restart"]');
  } else {newTest(level);firstFocus('.question-title');}
}
function selectAnswer(value,focus=false) {
  if(state.checked||state.result) return;
  const q=state.questions[state.index];
  if(!q.choices.includes(value)) return;
  state.choice=value;render();
  if(focus)firstFocus('.choice.selected');
}
function checkAnswer() {
  if(state.choice===null||state.checked||state.result)return;
  const q=state.questions[state.index], correct=state.choice===q.answer;
  state.answers.push({question:q,choice:state.choice,correct});
  state.checked=true;
  playCue(correct?'correct':'incorrect',saved.sound);
  render();firstFocus('[data-action="next"]');
}
function moveNext() {
  if(!state.checked)return;
  if(state.index===state.questions.length-1){
    state.result=true;
    saved.completed++;
    saved.best=Math.max(saved.best,countCorrect());
    writeSave();
    playCue(success()?'success':'retry',saved.sound);
    render();firstFocus('.result-title');
  } else {
    state.index++;state.choice=null;state.checked=false;
    render();firstFocus('.question-title');
  }
}
function header(){
  return '<header class="topbar"><div class="topbar-inner"><div class="brand"><span class="brand-mark" aria-hidden="true">m<span>✦</span></span><div class="brand-text">mehin<span>.</span><small>Riyaziyyat</small></div></div><div class="top-actions"><span class="bank-count">'+icon('grid',17)+' <strong>'+formatNum(BANK_COUNT)+'</strong> misal</span><button type="button" class="sound-button" data-action="sound" aria-pressed="'+saved.sound+'" aria-label="Səs '+(saved.sound?'açıqdır, söndür':'bağlıdır, aç')+'">'+icon(saved.sound?'volume':'mute',20)+' <span>Səs '+(saved.sound?'açıq':'bağlı')+'</span></button></div></div></header>';
}
function progressDots(){
  return state.questions.map((q,i)=>{
    const answer=state.answers[i], active=!state.result&&i===state.index;
    const label='Sual '+(i+1)+(answer?(answer.correct?', düzgün':', səhv'):active?', cari':'');
    const cl=answer?(answer.correct?' correct':' wrong'):active?' active':'';
    return '<div class="progress-dot'+cl+'" title="'+label+'" aria-label="'+label+'" '+(active?'aria-current="step"':'')+'>'+(answer?icon(answer.correct?'check':'close',18):i+1)+'</div>';
  }).join('');
}
function sidebar(){
  const right=countCorrect(),done=state.answers.length,wrong=done-right;
  return '<aside class="sidebar"><section class="side-card progress-card"><div class="side-heading"><span class="side-icon mint">'+icon('star')+'</span><div><h2>İrəliləyiş</h2><p>'+done+' / 10 cavablandırılıb</p></div></div><div class="mini-progress"><div style="width:'+done*10+'%"></div></div><div class="dots" aria-label="Sualların vəziyyəti">'+progressDots()+'</div><div class="score-pair"><div><span class="score-dot green"></span><strong>'+right+'</strong><span>Düzgün</span></div><div><span class="score-dot red"></span><strong>'+wrong+'</strong><span>Səhv</span></div></div></section><section class="side-card difficulty-card"><div class="side-heading"><span class="side-icon lavender">'+icon('book')+'</span><div><h2>Çətinlik</h2><p>Məşq səviyyəni seç</p></div></div><div class="levels">'+LEVELS.map((l,i)=>'<button type="button" class="level'+(state.level===l.id?' chosen':'')+'" data-level="'+l.id+'" aria-pressed="'+(state.level===l.id)+'"><span class="level-bars level-'+i+'"><i></i><i></i><i></i></span><span><strong>'+l.title+'</strong><small>'+l.description+'</small></span><span class="level-radio">'+(state.level===l.id?icon('check',14):'')+'</span></button>').join('')+'</div></section><section class="side-card record-card"><div class="side-heading"><span class="side-icon amber">'+icon('trophy')+'</span><div><h2>Ən yaxşı nəticə</h2><p>'+saved.completed+' tamamlanmış test</p></div></div><div class="record-score"><strong>'+saved.best+'</strong><span> / 10</span></div></section></aside>';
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
  const q=state.questions[state.index],type=TYPES[q.type],answered=state.answers[state.index];
  const desc=q.kind==='operator'?'Düzgün əməli dairəyə sürüşdür və ya toxunaraq seç.':q.kind==='relation'?'Rəqəmləri müqayisə et və düzgün işarəni seç.':q.type.startsWith('missing')?'Sual işarəsinin yerinə hansı ədəd gəlməlidir?':'Misalın düzgün cavabını seç.';
  const buttonLabel=state.index===9?'Nəticəni gör':'Növbəti sual';
  return '<section class="question-card"><div class="card-top"><div class="question-counter"><span class="counter-current">Sual '+(state.index+1)+'</span><span class="counter-total"> / 10</span></div><div class="topic-tag"><span>'+esc(type.icon)+'</span>'+type.label+'</div></div><div class="question-progress" aria-label="'+(state.index+1)+'-ci sual, 10 sualdan"><div style="width:'+(state.answers.length*10)+'%"></div></div><div class="question-content"><h1 class="question-title" tabindex="-1">'+(q.kind==='operator'?'Düzgün əməli tap':q.kind==='relation'?'Hansı işarə doğrudur?':q.type.startsWith('missing')?'Naməlum ədədi tap':'Cavabı tap')+'</h1><p class="question-subtitle">'+desc+'</p><div class="equation-panel '+(q.kind!=='number'?'operator-panel':'')+'">'+equation(q)+'</div><div class="choices '+(q.kind!=='number'?'symbol-choices':'')+'" role="group" aria-label="Cavab seçimləri">'+q.choices.map((choice,i)=>{
    const selected=state.choice===choice, correct=state.checked&&choice===q.answer, wrong=state.checked&&selected&&!correct;
    return '<button type="button" class="choice'+(selected?' selected':'')+(correct?' correct':'')+(wrong?' wrong':'')+'" data-answer="'+esc(choice)+'" '+(state.checked?'disabled':'')+' aria-pressed="'+selected+'" aria-label="Cavab '+esc(choice)+'"><span>'+esc(choice)+'</span>'+(correct?'<span class="choice-indicator">'+icon('check',18)+'</span>':wrong?'<span class="choice-indicator">'+icon('close',18)+'</span>':'')+'<span class="key-hint">'+(i+1)+'</span></button>';
  }).join('')+'</div>'+(answered?'<div class="feedback '+(answered.correct?'is-correct':'is-wrong')+'" role="status"><span class="feedback-icon">'+icon(answered.correct?'check':'bulb',24)+'</span><div><strong>'+ (answered.correct?'Əla, Mehin! Düzgün cavab!':'Bu dəfə alınmadı. Gəl öyrənək!')+'</strong><p>'+(!answered.correct?esc(wrongExplanation(q,answered.choice))+' ':'')+esc(q.explanation)+'</p></div></div>':'<p class="keyboard-tip">Klaviaturadan 1–'+q.choices.length+' düymələri ilə də seçə bilərsən.</p>')+'</div><div class="question-footer"><span class="footer-note">'+(state.checked?'İzahı oxu, sonra davam et.':state.choice===null?'Əvvəlcə cavabı seç.':'Cavabın hazırdır!')+'</span><button type="button" class="primary-button" data-action="'+(state.checked?'next':'check')+'" '+(state.choice===null?'disabled':'')+'>'+(state.checked?buttonLabel:'Cavabı yoxla')+' '+icon(state.checked?'arrow':'check',21)+'</button></div></section>';
}
function resultCard(){
  const correct=countCorrect(),won=success(),percent=correct*10;
  return '<section class="question-card result-card"><div class="result-banner '+(won?'won':'retry')+'"><div class="result-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div><div class="result-medal">'+icon(won?'trophy':'star',51)+'</div><h1 class="result-title" tabindex="-1">'+(won?'Təbriklər, Mehin!':'Yenidən cəhd et, Mehin!')+'</h1><p>'+(won?'Əla iş gördün! Riyaziyyatda bir addım da irəlilədin.':'Səhvlər öyrənməyin bir hissəsidir. İzahları oxu və bir daha sına.')+'</p><div class="result-score"><strong>'+correct+'</strong><span>/ 10</span><span class="percent">'+percent+'%</span></div><div class="result-bar"><span style="width:'+percent+'%"></span></div></div><div class="review-header"><div><h2>Cavabların</h2><p>Hər misalın həlli və izahı.</p></div><span class="review-count">'+correct+' düzgün · '+(10-correct)+' səhv</span></div><div class="review-list">'+state.answers.map((a,i)=>'<article class="review-item '+(a.correct?'review-correct':'review-wrong')+'"><span class="review-number">'+(i+1)+'</span><div class="review-body"><div class="review-equation">'+esc(completedEquation(a.question))+'</div>'+(!a.correct?'<div class="review-your-answer">Sənin cavabın: '+esc(a.choice)+' · Doğru: '+esc(a.question.answer)+'</div>':'')+'<p>'+esc(a.question.explanation)+'</p></div><span class="review-status" aria-label="'+(a.correct?'Düzgün':'Səhv')+'">'+icon(a.correct?'check':'close',18)+'</span></article>').join('')+'</div><div class="question-footer"><button type="button" class="primary-button full" data-action="new">'+icon('refresh',21)+' Yeni testə başla</button></div></section>';
}
function confirmation(){
  return state.confirm?'<div class="modal-backdrop"><section class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-title"><div class="side-icon lavender">'+icon('refresh',23)+'</div><h2 id="modal-title">Yeni test başlayaq?</h2><p>Bu testdəki cavabların silinəcək. Yeni 10 sual seçiləcək.</p><div class="modal-actions"><button type="button" class="secondary-button" data-action="cancel-restart">Davam et</button><button type="button" class="primary-button" data-action="confirm-restart">Yeni test</button></div></section></div>':'';
}
function render(){
  root.innerHTML=header()+'<main class="page"><div class="intro"><div><p class="eyebrow">SALAM, MEHİN! <span aria-hidden="true">✦</span></p><h2>Riyaziyyat məşqi<span>.</span></h2><p>Hər testdə 10 yeni misalla öyrən.</p></div><button type="button" class="secondary-button new-test" data-action="new">'+icon('refresh',19)+' Yeni test</button></div><div class="layout">'+(state.result?resultCard():questionCard())+sidebar()+'</div><footer class="site-footer"><span>Mehin<span class="brand-period">.</span> <span class="footer-divider">·</span> Hər gün bir az daha yaxşı!</span><span>8/10 və daha yüksək nəticə uğurlu testdir.</span></footer></main>'+confirmation();
}
root.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn||btn.disabled) return;
  if(state.confirm&&!['cancel-restart','confirm-restart'].includes(btn.dataset.action))return;
  if(btn.dataset.answer!==undefined){
    if(suppressClick){suppressClick=false;return;}
    selectAnswer(btn.dataset.answer,true);return;
  }
  if(btn.dataset.level){if(btn.dataset.level!==state.level)requestRestart(btn.dataset.level);return;}
  switch(btn.dataset.action){
    case 'sound': saved.sound=!saved.sound;writeSave();if(saved.sound)playCue('correct',true);render();firstFocus('[data-action="sound"]');break;
    case 'check': checkAnswer();break;
    case 'next': moveNext();break;
    case 'new': requestRestart();break;
    case 'cancel-restart': state.confirm=null;render();firstFocus('[data-action="new"]');break;
    case 'confirm-restart': newTest(state.confirm.level);firstFocus('.question-title');break;
  }
});
document.addEventListener('keydown',event=>{
  if(state.confirm){
    if(event.key==='Escape'){state.confirm=null;render();firstFocus('[data-action="new"]');}
    if(event.key==='Tab'){
      event.preventDefault();
      const buttons=[...document.querySelectorAll('.modal button')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
    }
    return;
  }
  if(state.result)return;
  if(/^[1-4]$/.test(event.key)&&!state.checked){
    const choice=state.questions[state.index].choices[Number(event.key)-1];
    if(choice!==undefined){event.preventDefault();selectAnswer(choice,true);}
  }
  if(event.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){
    event.preventDefault();if(state.checked)moveNext();else checkAnswer();
  }
});
// Pointer-driven drag supports mouse, pen and touch without requiring HTML drag-and-drop.
root.addEventListener('pointerdown',event=>{
  const tile=event.target.closest('.symbol-choices .choice');
  if(!tile||state.checked||event.button!==0)return;
  drag={pointer:event.pointerId,tile,value:tile.dataset.answer,x:event.clientX,y:event.clientY,active:false,ghost:null};
  tile.setPointerCapture(event.pointerId);
});
root.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.pointer)return;
  if(!drag.active&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>9){
    drag.active=true;drag.tile.classList.add('drag-origin');
    drag.ghost=document.createElement('div');drag.ghost.className='drag-ghost';drag.ghost.textContent=drag.value;document.body.append(drag.ghost);
  }
  if(!drag.active)return;
  drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';
  const slot=document.querySelector('#answer-slot'), rect=slot.getBoundingClientRect();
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
newTest(saved.level);
