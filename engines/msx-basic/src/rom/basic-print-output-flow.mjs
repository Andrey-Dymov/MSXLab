import { prepareBasicFormattedPrint } from './basic-print-formatted-value.mjs';
import { checkBasicPrintLineFit } from './basic-print-line-fit.mjs';
import { beginBasicPrintTextOutput } from './basic-print-text-output.mjs';
// Prepare numeric output until the machine-owned BIOS ISFLIO call.
export function prepareBasicPrintOutput(memory, registers, options = {}) {
  let s=prepareBasicFormattedPrint(memory,registers,options);
  if(s.pc===0xff52){
    if(options.onPrintFormatHook)options.onPrintFormatHook(memory,s);else if(memory.read(0xff52)!==0xc9)return s;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==0x4a61)throw new Error('H_PRTF changed return address');s=prepareBasicFormattedPrint(memory,s,options);
  }
  return s;
}
// After BIOS ISFLIO returns, continue to the first OUTDO or another boundary.
export function resumeBasicPrintOutput(memory, registers, options = {}) {
  let s=checkBasicPrintLineFit(memory,registers);
  if(s.pc===0x4a89)s=beginBasicPrintTextOutput(memory,s,options);
  return s;
}
