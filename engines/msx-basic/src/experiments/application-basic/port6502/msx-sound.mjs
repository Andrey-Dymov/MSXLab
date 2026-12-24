// SOUND statement at MSX1 BASIC $73CA–$73E3. It writes PSG registers through
// BIOS WRTPSG; this adapter records register changes but produces no audio.
// https://www.msx.org/wiki/SOUND
import {PsgRegisters} from '../../../core/psg-registers.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function createMsxSound({services, state, onWrite, psg = new PsgRegisters()}) {
  if (!services) throw new TypeError('SOUND requires BASIC parser services');
  if (onWrite !== undefined && typeof onWrite !== 'function') throw new TypeError('onWrite must be a function');

  function byte(value) {
    if (!Number.isFinite(value)) { services.FCERR(); throw new Error('FCERR returned'); }
    const n = Math.trunc(value);
    if (n < 0 || n > 255) { services.FCERR(); throw new Error('FCERR returned'); }
    return n;
  }

  function execute() {
    const write=(register,raw)=>{
      services.expr_require_end();
      const value=register===7?(raw&0x3f)|0x80:raw;
      psg.write(0xa0,register);psg.write(0xa1,value);
      onWrite?.({register,value,registers:psg.registers});
    };
    const acceptRegister=value=>{const register=byte(value);if(register>13){services.FCERR();throw new Error('FCERR returned');}return register;};
    if(!state){
      const register=acceptRegister(services.FRMEVL_C());
      if(services.CHRGOT()!==44){services.SNERR();throw new Error('SNERR returned');}services.CHRGET();
      write(register,byte(services.FRMEVL_C()));return;
    }
    let register;
    const runner=createMsxStatementRunner([
      createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept:value=>{register=acceptRegister(value);}}),
      ()=>{if(services.CHRGOT()!==44){services.SNERR();throw new Error('SNERR returned');}services.CHRGET();},
      createMsxArgumentStep(state,services,{kind:'number',accept:value=>write(register,byte(value))}),
    ]);
    if(!runner.resume())services.msxSuspendStatement(runner);
  }

  return {execute, psg};
}
