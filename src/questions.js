export const LEVELS = [
  { id: 'easy', title: 'Asan', limit: 20, description: '20-yə qədər · + −', ops: ['+', '−'] },
  { id: 'medium', title: 'Orta', limit: 99, description: '99-a qədər · + −', ops: ['+', '−'] },
  { id: 'hard', title: 'Çətin', limit: 99, description: '99-a qədər · + − × ÷', ops: ['+', '−', '×', '÷'] },
];
export const TYPES = {
  add: { label: 'Toplama', icon: '+' }, subtract: { label: 'Çıxma', icon: '−' },
  multiply: { label: 'Vurma', icon: '×' }, divide: { label: 'Bölmə', icon: '÷' },
  missingAdd: { label: 'Naməlumu tap', icon: '?' }, missingAddLeft: { label: 'Naməlumu tap', icon: '?' },
  missingSub: { label: 'Naməlumu tap', icon: '?' }, missingSubRight: { label: 'Naməlumu tap', icon: '?' },
  missingMul: { label: 'Naməlumu tap', icon: '?' }, missingDiv: { label: 'Naməlumu tap', icon: '?' },
  greater: { label: 'Əməli tap', icon: '>' }, less: { label: 'Əməli tap', icon: '<' },
  equal: { label: 'Əməli tap', icon: '=' }, compare: { label: 'Müqayisə', icon: '≠' },
};
export function calculate(a, op, b) {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '×') return a * b;
  if (op === '÷') return b && a % b === 0 ? a / b : NaN;
  return NaN;
}
export function matches(left, relation, right) {
  return relation === '>' ? left > right : relation === '<' ? left < right : left === right;
}
function seededRandom(seed) {
  let state = seed;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
const between = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
function shuffle(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function makeBank(level) {
  const { limit, id, ops } = level;
  const rng = seededRandom(873 + limit + (id === 'hard' ? 71 : 0));
  const map = new Map();
  function add(type, a, b, c, answer, equation, explanation, kind = 'number', relation = '') {
    const key = [id,type,a,b,c,relation].join(':');
    if (!map.has(key)) map.set(key, { id:key, type, kind, level:id, a,b,c, relation, answer:String(answer), equation, explanation });
  }
  function arithmetic(a,b) {
    if (a+b<=limit && (id==='easy'||a+b>=10)) {
      const sum=a+b;
      add('add',a,b,sum,sum,[a,'+',b,'=','?'], a+' + '+b+' = '+sum+'. '+a+' ədədinin üzərinə '+b+' əlavə etdikdə '+sum+' alınır.');
      add('missingAdd',a,b,sum,b,[a,'+','?','=',sum], 'Naməlum toplananı tapmaq üçün cəmdən məlum toplananı çıxırıq: '+sum+' − '+a+' = '+b+'.');
      add('missingAddLeft',a,b,sum,a,['?','+',b,'=',sum], 'Cəmdən məlum toplananı çıxırıq: '+sum+' − '+b+' = '+a+'.');
      add('missingSub',sum,b,a,sum,['?','−',b,'=',a], 'Naməlum azalanı tapmaq üçün fərqin üzərinə çıxılanı əlavə edirik: '+a+' + '+b+' = '+sum+'.');
    }
    if (a>=b && (id==='easy'||a>=10)) {
      const diff=a-b;
      add('subtract',a,b,diff,diff,[a,'−',b,'=','?'], a+' − '+b+' = '+diff+'. '+a+' ədədindən '+b+' çıxırıq, '+diff+' qalır.');
      add('missingSubRight',a,b,diff,b,[a,'−','?','=',diff], 'Çıxılanı tapmaq üçün azalandan fərqi çıxırıq: '+a+' − '+diff+' = '+b+'.');
    }
    if(id==='easy'||Math.max(a,b)>=10){
      const rel=a>b?'>':a<b?'<':'=';
      add('compare',a,b,0,rel,[a,'?',b], a+' '+(rel==='>'?'ədədi '+b+' ədədindən böyükdür.':rel==='<'?'ədədi '+b+' ədədindən kiçikdir.':'və '+b+' bərabərdir.')+' Doğru işarə '+rel+'-dir.','relation');
    }
    if(id==='hard'&&a>=2&&b>=2&&a*b<=limit){
      const product=a*b;
      add('multiply',a,b,product,product,[a,'×',b,'=','?'], a+' × '+b+' = '+product+'. '+a+' ədədini '+b+' dəfə toplasaq, '+product+' alınar.');
      add('divide',product,b,a,a,[product,'÷',b,'=','?'], product+' ÷ '+b+' = '+a+', çünki '+a+' × '+b+' = '+product+'.');
      add('missingMul',a,b,product,b,[a,'×','?','=',product], 'Naməlum vuruğu tapmaq üçün hasili məlum vuruğa bölürük: '+product+' ÷ '+a+' = '+b+'.');
      add('missingDiv',product,b,a,product,['?','÷',b,'=',a], 'Bölünəni tapmaq üçün qisməti bölənə vururuq: '+a+' × '+b+' = '+product+'.');
    }
  }
  function operators(a,b) {
    // All possible results are whole numbers from 0 to the level limit.
    // This ensures every question has exactly one mathematically valid operation.
    const values=ops.map(op=>({op,value:calculate(a,op,b)}));
    if(values.some(v=>!Number.isInteger(v.value)||v.value<0||v.value>limit)) return;
    const ascending=[...values].sort((x,y)=>x.value-y.value);
    const low=ascending[0].value, high=ascending.at(-1).value;
    const nextLow=ascending[1].value, nextHigh=ascending.at(-2).value;
    const thresholds=(lo,hi)=>{
      if(lo>hi)return [];
      if(hi-lo<=4)return Array.from({length:hi-lo+1},(_,i)=>lo+i);
      return [...new Set([lo,hi,between(rng,lo,hi),between(rng,lo,hi),Math.floor((lo+hi)/2)])];
    };
    function addOperator(relation,type,c){
      const valid=values.filter(({value})=>matches(value,relation,c));
      if(valid.length!==1)return;
      const {op,value}=valid[0];
      const other=values.filter(v=>v.op!==op).map(v=>a+' '+v.op+' '+b+' = '+v.value).join('; ');
      add(type,a,b,c,op,[a,'?',b,relation,c],a+' '+op+' '+b+' = '+value+'. '+value+' '+relation+' '+c+' doğrudur. Digər nəticələr: '+other+'.','operator',relation);
    }
    for(const c of thresholds(nextHigh,high-1))addOperator('>','greater',c);
    for(const c of thresholds(low+1,nextLow))addOperator('<','less',c);
    for(const c of new Set(values.map(v=>v.value)))addOperator('=','equal',c);
  }
  // A reasonably sized deterministic bank, with a randomized test drawn from it.
  for(let a=1;a<=limit;a++)for(let b=1;b<=limit;b++){
    // Keep the medium / hard bank broad, but avoid creating tens of thousands of
    // nearly identical arithmetic items where the operands are interchangeable.
    if(id==='easy'||a===b||(a*37+b*17)%3!==0)arithmetic(a,b);
    if(a>=b&&b>=2&&(id==='easy'||a>=10||id==='hard'))operators(a,b);
  }
  return [...map.values()];
}
export const BANKS = Object.fromEntries(LEVELS.map(level=>[level.id,makeBank(level)]));
export const BANK_COUNT = new Set(Object.values(BANKS).flatMap(bank=>bank.map(q=>q.equation.join(' ')))).size;
const GROUPS=Object.fromEntries(LEVELS.map(l=>{
  const groups={};for(const q of BANKS[l.id]){
    const key=q.type==='compare'?'compare'+q.answer:q.type;
    (groups[key]??=[]).push(q);
  }return [l.id,groups];
}));
function numberChoices(q,rng){
  const ans=Number(q.answer),limit=LEVELS.find(l=>l.id===q.level).limit;
  const nearby=new Set([ans]);let delta=1;
  while(nearby.size<4){
    const sign=rng()<0.5?-1:1;
    const candidate=ans+delta*sign;
    if(candidate>=0&&candidate<=limit)nearby.add(candidate);
    const other=ans-delta*sign;
    if(nearby.size<4&&other>=0&&other<=limit)nearby.add(other);
    delta++;
  }
  return shuffle([...nearby].map(String),rng);
}
const family=type=>type.startsWith('missing')?'missing':['greater','less','equal'].includes(type)?'operator':type==='compare'?'compare':'arithmetic';
export const QUESTION_COUNTS=[5,10,20];
export function selectTest(level,recent=[],rng=Math.random,count=10){
  if(!QUESTION_COUNTS.includes(count))count=10;
  const config=LEVELS.find(l=>l.id===level)||LEVELS[0], groups=GROUPS[config.id], hard=config.id==='hard';
  const seen=new Set(recent), used=new Set(), usedPairs=new Set(), usedShapes=new Set(), picked=[];
  const missingTypes=['missingAdd','missingAddLeft','missingSub','missingSubRight',...(hard?['missingMul','missingDiv']:[])];
  const tenSlots=()=>{
    const missing=shuffle(missingTypes,rng);
    const operatorEquality=rng()<0.18;
    const comparisonEquality=!operatorEquality&&rng()<0.12;
    const slots=['add','subtract',...(hard?['multiply','divide']:[]),...missing.slice(0,2),'greater','less',operatorEquality?'equal':rng()<.5?'greater':'less'];
    if(hard)slots.push(comparisonEquality?'compare=':rng()<.5?'compare<':'compare>');
    else {
      slots.push('compare<','compare>',rng()<.45?missing[2]:rng()<.5?'add':'subtract');
      if(comparisonEquality)slots[rng()<.5?7:8]='compare=';
    }
    return slots;
  };
  const pick=list=>list[Math.floor(rng()*list.length)];
  const slots=count===5
    ? [hard?pick(['add','subtract']):'add',hard?pick(['multiply','divide']):'subtract',pick(missingTypes),rng()<.12?'equal':pick(['greater','less']),pick(['compare<','compare>'])]
    : count===20?[...tenSlots(),...tenSlots()]:tenSlots();
  for(const type of slots){
    const source=groups[type]||[];
    const pair=q=>[q.a,q.b].sort((a,b)=>a-b).join(':');
    const shape=q=>q.equation.join(' ');
    const fresh=source.filter(q=>!seen.has(q.id)&&!used.has(q.id)&&!usedPairs.has(pair(q))&&!usedShapes.has(shape(q)));
    const available=fresh.length?fresh:source.filter(q=>!seen.has(q.id)&&!used.has(q.id)&&!usedShapes.has(shape(q)));
    const candidates=available.length?available:source.filter(q=>!used.has(q.id)&&!usedShapes.has(shape(q)));
    const q=candidates[Math.floor(rng()*candidates.length)];
    if(!q)throw new Error('Missing question type: '+type);
    used.add(q.id);usedPairs.add(pair(q));usedShapes.add(shape(q));picked.push(q);
  }
  // Randomize the test order while avoiding adjacent questions of the same family.
  const remaining=shuffle(picked,rng), ordered=[];
  while(remaining.length){
    const last=ordered.at(-1);
    const options=remaining.filter(q=>!last||family(q.type)!==family(last.type));
    const choices=options.length?options:remaining;
    const counts=choices.map(q=>remaining.filter(i=>family(i.type)===family(q.type)).length);
    const max=Math.max(...counts),best=choices.filter((_,i)=>counts[i]===max);
    const q=best[Math.floor(rng()*best.length)];
    ordered.push(q);remaining.splice(remaining.indexOf(q),1);
  }
  return ordered.map(q=>({...q,choices:q.kind==='number'?numberChoices(q,rng):q.kind==='operator'?shuffle(config.ops,rng):shuffle(['<','=','>'],rng)}));
}
export function completedEquation(q,answer=q.answer){
  return q.equation.map(token=>token==='?'?answer:String(token)).join(' ');
}
