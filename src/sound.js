// Web Audio cues retain the established local, no-download sound workflow.
// Original short musical cues; no recorded or external music.
let context;
function getAudio() {
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume().catch(()=>{});
    return context;
  } catch { return null; }
}
const cues = {
  correct: [[660,0,.11],[880,.105,.20]],
  incorrect: [[330,0,.15],[247,.14,.21]],
  success: [[392,0,.13],[523,.13,.13],[659,.26,.13],[784,.39,.43],[523,.39,.43]],
  retry: [[392,0,.16],[349,.17,.16],[294,.34,.30],[440,.68,.20]],
};
export function playCue(name, enabled) {
  if(!enabled) return;
  const ctx=getAudio();
  if(!ctx) return;
  const now=ctx.currentTime+.015;
  for(const [freq,offset,duration] of cues[name]||[]) {
    const osc=ctx.createOscillator(), gain=ctx.createGain(), t=now+offset;
    osc.type = name==='incorrect'?'sine':'triangle';
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.075,t+.025);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t+duration+.015);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
}
