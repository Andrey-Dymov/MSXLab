import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';
// Synchronous host port contract. Hardware devices must be supplied by the host;
// an unavailable model is reported explicitly rather than simulated as success.
export function createMsxPorts(host) {
  return {
    read(port) {
      if(typeof host.readPort!=='function') throw new Error('INP: модель портов ввода-вывода не подключена');
      const value=host.readPort(port);
      if(!Number.isInteger(value)||value<0||value>255) throw new Error('INP: устройство вернуло некорректный байт');
      return value;
    },
    write(port,value) {
      if(typeof host.writePort!=='function') throw new Error('OUT: модель портов ввода-вывода не подключена');
      const result=host.writePort(port,value);
      if(result && typeof result.then==='function') throw new Error('OUT: требуется синхронное устройство портов');
      if(result===false) throw new Error('OUT: устройство отклонило запись');
    },
  };
}

export function tryMsxOut(state, services) {
  if(!services?.IS_MSX || state.A!==79) return false;
  const {MEM,B}=state, at=n=>MEM[(B.TXTPTR+n)&65535];
  if(at(1)!==85 || at(2)!==84) return false;
  for(let i=0;i<3;i++)services.CHRGET();
  let phase=0,port;
  function accept(value){
    if(phase===0){port=value;if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();phase=1;return;}
    services.expr_require_end();
    if(!Number.isFinite(port)||!Number.isFinite(value)||port<0||port>255||value<0||value>255)services.FCERR();
    state.msxPorts.write(Math.trunc(port),Math.trunc(value));phase=2;
  }
  const runner=createMsxStatementRunner(()=>phase===2?null:createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept}));
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
