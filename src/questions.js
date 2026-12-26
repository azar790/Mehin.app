export const LEVELS = [
  { id: 'easy', title: 'Başlanğıc', limit: 20, description: '20-yə qədər' },
  { id: 'medium', title: 'Orta', limit: 100, description: '100-ə qədər' },
  { id: 'hard', title: 'Çətin', limit: 1000, description: '1000-ə qədər' },
];
export const TYPES = {
  add: { label: 'Toplama', icon: '+' },
  subtract: { label: 'Çıxma', icon: '−' },
  missingSub: { label: 'Naməlumu tap', icon: '?' },
  missingAdd: { label: 'Naməlumu tap', icon: '?' },
  greater: { label: 'Əməli tap', icon: '>' },
  less: { label: 'Əməli tap', icon: '<' },
  equal: { label: 'Əməli tap', icon: '=' },
  compare: { label: 'Müqayisə', icon: '≠' },
};
const OPS = ['+', '−', '×', '÷'];
const RELS = ['<', '>', '='];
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
  const { limit, id } = level;
  const rng = seededRandom(873 + limit);
  const map = new Map();
  function add(type, a, b, c, answer, equation, explanation, kind = 'number', relation = '') {
    const key = [id,type,a,b,c,relation].join(':');
    if (!map.has(key)) map.set(key, { id: key, type, kind, level: id, a, b, c, relation, answer: String(answer), equation, explanation });
  }
  function arithmetic(a,b) {
    if (a + b <= limit) {
      const sum = a+b;
      add('add',a,b,sum,sum,[a,'+',b,'=','?'], a+' + '+b+' = '+sum+'. '+a+' ədədinin üzərinə '+b+' əlavə etdikdə '+sum+' alınır.');
      add('missingAdd',a,b,sum,b,[a,'+','?','=',sum], 'Naməlum toplananı tapmaq üçün cəmdən məlum toplananı çıxırıq: '+sum+' − '+a+' = '+b+'.');
      add('missingSub',sum,b,a,sum,['?','−',b,'=',a], 'Naməlum azalanı tapmaq üçün fərqin üzərinə çıxılanı əlavə edirik: '+a+' + '+b+' = '+sum+'.');
    }
    if (a >= b) add('subtract',a,b,a-b,a-b,[a,'−',b,'=','?'], a+' − '+b+' = '+(a-b)+'. '+a+' ədədindən '+b+' çıxırıq, '+(a-b)+' qalır.');
    let rel = a > b ? '>' : a < b ? '<' : '=';
    add('compare',a,b,0,rel,[a,'?',b], a+' '+(rel==='>'?'ədədi '+b+' ədədindən böyükdür.':rel==='<'?'ədədi '+b+' ədədindən kiçikdir.': 'və '+b+' bərabərdir.')+' Doğru işarə '+rel+'-dir.', 'relation');
  }
  function operators(a,b) {
    const values = OPS.map(op => ({op, value: calculate(a,op,b)})).filter(({value}) => Number.isFinite(value));
    const thresholds = new Set(values.flatMap(({value}) => [value-1,value,value+1]).filter(v => v>=0 && v<=limit));
    for (const c of thresholds) for (const [relation,type] of [['>','greater'],['<','less'],['=','equal']]) {
      const valid = values.filter(({value}) => matches(value,relation,c));
      if (valid.length !== 1 || valid[0].value < 0 || valid[0].value > limit) continue;
      const {op,value} = valid[0];
      const other = values.filter(v => v.op !== op).map(v=>a+' '+v.op+' '+b+' = '+v.value).join('; ');
      add(type,a,b,c,op,[a,'?',b,relation,c],a+' '+op+' '+b+' = '+value+'. '+value+' '+relation+' '+c+' doğrudur. Digər mümkün tam nəticələr: '+other+'.','operator',relation);
    }
  }
  if (limit === 20) {
    for(let a=0;a<=limit;a++) for(let b=0;b<=limit;b++) arithmetic(a,b);
    for(let a=2;a<=limit;a++) for(let b=2;b<=limit;b++) if(a*b<=limit || a%b===0) operators(a,b);
  } else {
    for(let i=0;i<2400;i++){
      const a=between(rng,0,limit), b=i%3===0?a:between(rng,0,limit);
      arithmetic(a,b);
      arithmetic(b,a);
      const opA=between(rng,2,Math.floor(Math.sqrt(limit)*2)), opB=between(rng,2,Math.max(2,Math.floor(limit/opA)));
      operators(opA,opB);
      if(i%2===0) operators(opA*opB,opB);
    }
  }
  return [...map.values()];
}
export const BANKS = Object.fromEntries(LEVELS.map(level=>[level.id,makeBank(level)]));
export const BANK_COUNT = Object.values(BANKS).reduce((n,bank)=>n+bank.length,0);
function numberChoices(q, rng) {
  const ans=Number(q.answer), limit=LEVELS.find(l=>l.id===q.level).limit;
  const nearby = new Set([ans]);
  let delta=1;
  while(nearby.size<4){
    const sign=rng()<0.5?-1:1;
    const candidate=ans+delta*sign;
    if(candidate>=0 && candidate<=limit) nearby.add(candidate);
    const other=ans-delta*sign;
    if(nearby.size<4 && other>=0 && other<=limit) nearby.add(other);
    delta++;
  }
  return shuffle([...nearby].map(String),rng);
}
export function selectTest(level, recent = [], rng = Math.random) {
  const bank=BANKS[level] || BANKS.easy, seen=new Set(recent), used=new Set();
  const picked=[];
  const choose=(source)=>{
    const fresh=source.filter(q=>!seen.has(q.id)&&!used.has(q.id));
    const available=fresh.length?fresh:source.filter(q=>!used.has(q.id));
    const q=available[Math.floor(rng()*available.length)];
    if(!q) return;
    used.add(q.id);
    picked.push(q);
  };
  for(const type of Object.keys(TYPES)) choose(bank.filter(q=>q.type===type));
  while(picked.length<10) choose(bank);
  return shuffle(picked,rng).map(q=>({...q,choices:q.kind==='number'?numberChoices(q,rng):q.kind==='operator'?[...OPS]:['<','=','>']}));
}
export function completedEquation(q, answer=q.answer) {
  return q.equation.map(token=>token==='?'?answer:String(token)).join(' ');
}
