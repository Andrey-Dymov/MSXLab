// MSX BASIC PLAY subset: MML is parsed into timed PSG-channel events.
// See https://www.msx.org/wiki/PLAY; PSG waveform/envelope is the host's job.
export class MmlError extends Error {}
const defaults = () => ({tempo:120, octave:4, length:4, volume:8, envelope:0, period:255, envelopeEnabled:false});
// MSX1 ROM pitch divisors for octave 1; each subsequent octave halves the
// divider with rounding. WebMSX clocks its PSG audio at CPU clock / 32.
const pitchDivisors = [3421,3228,3047,2876,2715,2562,2419,2283,2155,2034,1920,1812];
const psgFrequency = (octave,semitone) => 112005 / Math.round(pitchDivisors[semitone] / 2**(octave-1));
export function createMsxMusic({resolveVariable} = {}) {
  let channels = Array.from({length:3}, defaults);
  // PAL MSX1 BIOS programs PSG tone period 85 at volume 7. A real ROM trace
  // produced five durations of roughly 44–46 ms, varying with interrupt work.
  function beep() { channels = Array.from({length:3}, defaults); return {kind:'beep', frequency:112005/85, volume:7, duration:0.045}; }
  function play(strings) {
    if (strings.length > 3) throw new MmlError('PLAY: только три канала PSG');
    const next = channels.map(c => ({...c})), events = [], durations = [0,0,0];
    function variableReference(text,start) {
      const m=/^\s*([A-Z][A-Z0-9]*[$%]?)/.exec(text.slice(start));
      if(!m)return null;
      let end=start+m[0].length, next=end;
      while(/\s/.test(text[next]??''))next++;
      if(text[next]==='(') {
        let depth=0, i=next;
        for(;i<text.length;i++) {
          if(text[i]==='(')depth++;
          else if(text[i]===')' && --depth===0) { i++; break; }
        }
        if(depth!==0)throw new MmlError('PLAY: незакрытый индекс массива');
        end=i;
      }
      return {name:text.slice(start+m[0].length-m[1].length,end).replace(/\s+$/,''),end};
    }
    for (let channel=0; channel<strings.length; channel++) {
      const expand = (text,depth=0) => {
        if(depth>16)throw new MmlError('PLAY: слишком глубокая вложенность X');
        // The 255-character limit applies to each BASIC string, not to the
        // combined sequence produced by X (MSX1 ROM accepts longer expansions).
        if(text.length>255)throw new MmlError('PLAY: строка длиннее 255 символов');
        let out='';
        for(let i=0;i<text.length;) {
          // A numeric substitution may itself refer to a variable named X.
          if(text[i]==='=') { const end=text.indexOf(';',i); if(end<0){out+=text.slice(i);break;} out+=text.slice(i,end+1);i=end+1;continue; }
          if(text[i]==='X') {
            const ref=variableReference(text,i+1);
            if(ref && /\$(?:\s*\(|$)/.test(ref.name)) {
              const end=text.indexOf(';',ref.end);if(end<0)throw new MmlError('PLAY: ожидается ;');
              const value=resolveVariable?.(ref.name);if(typeof value!=='string')throw new MmlError('PLAY: неизвестная строковая переменная');
              out+=expand(value.toUpperCase(),depth+1);i=end+1;continue;
            }
          }
          out+=text[i++];
        }
        return out;
      };
      const text = expand(strings[channel].toUpperCase()), state=next[channel]; let p=0, time=0;
      const integer = () => {
        if(text[p]==='=') { p++; const ref=variableReference(text,p);
          if(!ref || /\$(?:\s*\(|$)/.test(ref.name))throw new MmlError('PLAY: ожидается числовая переменная и ;');
          const end=text.indexOf(';',ref.end);if(end<0)throw new MmlError('PLAY: ожидается ;');p=end+1;
          const n=resolveVariable?.(ref.name);if(typeof n!=='number'||!Number.isFinite(n))throw new MmlError('PLAY: неизвестная числовая переменная');return Math.trunc(n); }
        const m=/^\d+/.exec(text.slice(p)); if (!m) return null; p+=m[0].length; return Number(m[0]);
      };
      const value = (min,max,fallback) => { const n=integer(); if(n===null && fallback!==undefined) return fallback; if(n===null||n<min||n>max) throw new MmlError('PLAY: недопустимый параметр'); return n; };
      // MSX1 PAL queues integer 50 Hz interrupt ticks, with a five-tick minimum.
      // N0 follows the ROM's short-pause path, whose implicit divisor is 78.
      const duration = length => {
        let ticks=Math.floor(12000/state.tempo/length), extra=ticks;
        while(text[p]==='.') { p++; ticks+=Math.ceil(extra/2); extra=Math.floor(extra/2); }
        return Math.max(5,ticks)/50;
      };
      while(p<text.length) {
        if (/\s/.test(text[p])) { p++; continue; }
        const op=text[p++];
        if(op==='T') { state.tempo=value(32,255,120); continue; }
        if(op==='O') { state.octave=value(1,8,4); continue; }
        if(op==='L') { state.length=value(1,64,4); continue; }
        if(op==='V') { state.volume=value(0,15,8); state.envelopeEnabled=false; continue; }
        if(op==='S') { state.envelope=value(0,15,1); state.envelopeEnabled=true; continue; }
        if(op==='M') { state.period=value(1,65536,255); continue; }
        if(op==='R') { time+=duration(value(1,64,state.length)); continue; }
        if(op==='N') {
          const number=value(0,96), seconds=duration(number ? state.length : 78);
          if(number) events.push({channel,start:time,duration:seconds,frequency:psgFrequency(1+Math.floor(number/12),number%12),volume:state.volume,envelope:state.envelope,period:state.period,envelopeEnabled:state.envelopeEnabled});
          time+=seconds; continue;
        }
        if('ABCDEFG'.includes(op)) {
          let semitone={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[op];
          if(text[p]==='+'||text[p]==='#') { semitone=(semitone+1)%12; p++; }
          else if(text[p]==='-') { semitone=(semitone+11)%12; p++; }
          const length=value(1,64,state.length), seconds=duration(length);
          events.push({channel,start:time,duration:seconds,frequency:psgFrequency(state.octave,semitone),volume:state.volume,envelope:state.envelope,period:state.period,envelopeEnabled:state.envelopeEnabled});
          time+=seconds; continue;
        }
        throw new MmlError(`PLAY: команда ${op} пока не поддерживается`);
      }
      durations[channel] = time;
    }
    channels=next; events.channelDurations = durations; return events;
  }
  return {beep,play};
}
