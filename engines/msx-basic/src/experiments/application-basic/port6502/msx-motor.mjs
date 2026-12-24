import {TOKENS} from './tables.mjs';

// Device callbacks are synchronous; this changes only motor control, not tape data.
export function createMsxMotor(host) {
  let known=null;
  return {
    set(mode) {
      if(typeof host.setTapeMotor!=='function') throw new Error('MOTOR: кассетный мотор не подключён');
      if(mode===null && known===null) {
        if(typeof host.getTapeMotor!=='function') throw new Error('MOTOR: исходное состояние мотора неизвестно');
        known=host.getTapeMotor();if(typeof known!=='boolean')throw new Error('MOTOR: некорректное состояние устройства');
      }
      const next=mode===null?!known:mode, result=host.setTapeMotor(next);
      if(result!==undefined && result!==true)throw new Error('MOTOR: устройство отклонило управление');
      known=next;
    },
  };
}

// MOTOR remains M,O,TO-token,R in the current tokenizer.
export function tryMsxMotor(state, services) {
  if(!services?.IS_MSX || state.A!==77)return false;
  const {MEM,B}=state, at=n=>MEM[(B.TXTPTR+n)&65535];
  if(at(1)!==79||at(2)!==TOKENS.TOTK||at(3)!==82)return false;
  for(let i=0;i<4;i++)services.CHRGET();
  let mode=null;
  if(services.CHRGOT()===TOKENS.ONK){mode=true;services.CHRGET();}
  else if(services.CHRGOT()===0xe8){mode=false;services.CHRGET();}
  services.expr_require_end();state.msxMotor.set(mode);return true;
}
