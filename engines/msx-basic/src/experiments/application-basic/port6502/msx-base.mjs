import {TOKENS} from './tables.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';
// Default MSX1 VRAM table addresses.
export const MSX1_BASE_DEFAULTS=Object.freeze([
  0,0,2048,0,0, 6144,8192,0,6912,14336,
  6144,8192,0,6912,14336, 2048,0,0,6912,14336,
]);

export function isMsxBase(state, services) {
  if(!services?.IS_MSX || services.CHRGOT()!==66)return false;
  const {MEM,B}=state,p=B.TXTPTR;
  if(MEM[(p+1)&65535]!==65||MEM[(p+2)&65535]!==83||MEM[(p+3)&65535]!==69)return false;
  let end=(p+4)&65535;while(MEM[end]===32||MEM[end]===9)end=(end+1)&65535;
  return MEM[end]===40;
}

export function rejectMsxBaseWrite(state, services) {
  if(!isMsxBase(state,services))return false;
  for(let i=0;i<5;i++)services.CHRGET();
  let index;
  const runner=createMsxStatementRunner([
    createMsxArgumentStep(state,services,{kind:'number',options:{stopAtRightParen:true},accept(rawIndex){
      index=Math.trunc(rawIndex);
      if(services.CHRGOT()!==41)services.SNERR();services.CHRGET();
      if(services.CHRGOT()!==TOKENS.EQULTK)services.SNERR();services.CHRGET();
    }}),
    createMsxArgumentStep(state,services,{kind:'number',accept(rawValue){
      const value=Math.trunc(rawValue);services.expr_require_end();
      if(!Number.isFinite(index)||index<0||index>19||!Number.isFinite(value)||value<0||value>=0x4000)services.FCERR();
      if(![11,12].includes(index)||![0,0x2000].includes(value))throw new Error('BASE: поддерживаются только адреса таблиц SCREEN 2 0 и &H2000');
      state.msxBaseTables[index]=value;
      state.msxVideo.setScreen2Bases(state.msxBaseTables[12],state.msxBaseTables[11],(state.screenMode??0)===2);
      services.msxBaseChanged?.();
    }}),
  ]);
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
