// Approximate PSG audio; time and channel queues remain independent.
export function createBrowserAudio(AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let context, ends = [0,0,0], active = [];
  function ready() {
    if (!AudioContextClass) throw new Error('В этом браузере нет Web Audio');
    context ??= new AudioContextClass();
    if (context.state === 'suspended') void context.resume();
    return context;
  }
  function stop() {
    for (const osc of active) { try { osc.stop(); } catch {} }
    active = []; ends = [0,0,0];
  }
  function envelopeLevel(shape,step) {
    const cont=!!(shape&8), attack=!!(shape&4), alternate=!!(shape&2), hold=!!(shape&1), cycle=Math.floor(step/16), phase=step%16;
    if(cycle>0 && !cont)return 0;
    if(cycle>0 && hold)return (attack!==alternate)?15:0;
    const rising=attack !== (alternate && !!(cycle&1)); return rising?phase:15-phase;
  }
  // WebMSX's 16 PSG levels use half-octave amplitude steps; zero is silent.
  function psgLevel(level) { level=Math.max(0,Math.min(15,level)); return level ? Math.pow(2,(level-15)/2) : 0; }
  function tone(ctx, event, time) {
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type='square'; osc.frequency.setValueAtTime(event.frequency,time);
    if(event.envelopeEnabled) {
      const period=Math.max(1,event.period), stepSeconds=period*16/1789772.5;
      const steps=Math.ceil(event.duration/stepSeconds), stride=Math.max(1,Math.ceil(steps/256));
      for(let i=0;i<steps;i+=stride) {const level=envelopeLevel(event.envelope,i); gain.gain.setValueAtTime(psgLevel(level)*0.045,time+i*stepSeconds);}
    } else gain.gain.setValueAtTime(psgLevel(event.volume)*0.045,time);
    gain.gain.setValueAtTime(0,time+event.duration);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(time); osc.stop(time+event.duration);
    active.push(osc); osc.onended=()=>{active=active.filter(x=>x!==osc);};
  }
  function beep(event) { stop(); const ctx=ready(); tone(ctx,{...event,duration:event.duration??0.045,psgVolume:true},ctx.currentTime); }
  function play(events) {
    if (!events.length && !events.channelDurations?.some(Boolean)) return;
    const ctx=ready();
    const origins=ends.map(end=>Math.max(end,ctx.currentTime));
    for (let channel=0; channel<3; channel++) ends[channel]=origins[channel]+(events.channelDurations?.[channel] ?? 0);
    for(const event of events) {
      tone(ctx,event,origins[event.channel]+event.start);
      ends[event.channel]=Math.max(ends[event.channel], origins[event.channel]+event.start+event.duration);
    }
  }
  return {beep,play,stop};
}
