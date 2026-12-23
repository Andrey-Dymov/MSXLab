import { prepareBasicPrintOutput } from './basic-print-output-flow.mjs';
import { prepareBasicNumberFormat } from './basic-number-format-flow.mjs';
import { dispatchBasicPrintValue } from './basic-print-value-dispatch.mjs';
import { continueBasicExpression } from './basic-expression-flow.mjs';
import { resolveBasicNumericFactor } from './basic-numeric-factor.mjs';
import { classifyBasicExpressionOperator } from './basic-expression-operator-classify.mjs';
import { beginBasicExpressionFactor } from './basic-expression-factor-start.mjs';
import { beginBasicExpression } from './basic-expression-start.mjs';
import { getBasicCharacter } from './get-basic-character.mjs';
import { beginBasicPrint } from './basic-print-start.mjs';
import { enterBasicDirectStatement } from './basic-direct-statement-entry.mjs';
import { dispatchBasicStatement } from './basic-statement-dispatch.mjs';
// Resume direct input after BIOS ISFLIO and stop at the selected statement path.
export function dispatchBasicDirectInput(memory, registers, options = {}) {
  let s=enterBasicDirectStatement(memory,registers);
  if(s.pc!==0x4640)return s;
  s=dispatchBasicStatement(memory,s,options);
  if(s.pc===0xff43){
    if(options.onStatementDispatchHook)options.onStatementDispatchHook(memory,s);else if(memory.read(0xff43)!==0xc9)return s;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==0x4649)throw new Error('H_GONE changed return address');
    s=dispatchBasicStatement(memory,s,options);
  }
  return s;
}

// Enter a selected PRINT handler; other statement handlers remain boundaries.
export function dispatchBasicDirectToPrint(memory, registers, options = {}) {
  let s=dispatchBasicDirectInput(memory,registers,options);
  if(s.pc===0x4666)s=getBasicCharacter(memory,s,{...options,advance:true});
  if(s.pc===0x4a24)s=beginBasicPrint(memory,s,options);
  return s;
}

// Continue a PRINT operand through the expression prologue and H_FRME.
export function dispatchBasicDirectToExpression(memory, registers, options = {}) {
  let s=dispatchBasicDirectToPrint(memory,registers,options);
  if(s.pc!==0x4c64)return s;
  s=beginBasicExpression(memory,s);
  if(s.pc===0xff66){
    if(options.onExpressionHook)options.onExpressionHook(memory,s);else if(memory.read(0xff66)!==0xc9)return s;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==0x4c70)throw new Error('H_FRME changed return address');
    s=beginBasicExpression(memory,s);
  }
  return s;
}

// Dispatch PRINT and classify its first expression factor.
export function dispatchBasicDirectToFactor(memory, registers, options = {}) {
  const s=dispatchBasicDirectToExpression(memory,registers,options);
  return s.pc===0x4dc7?beginBasicExpressionFactor(memory,s,options):s;
}

// Resolve a numeric factor and classify the following operator.
export function dispatchBasicDirectNumericExpression(memory, registers, options = {}) {
  let s=dispatchBasicDirectToFactor(memory,registers,options);
  if(s.pc===0xff70||s.pc===0x4e9b)s=continueBasicExpression(memory,s,options);
  if(s.pc===0x46b8)s=resolveBasicNumericFactor(memory,s,options);
  if(s.pc===0x4c73)s=classifyBasicExpressionOperator(memory,s);
  return s;
}

// Continue a numeric expression to an operator execution or other boundary.
export function dispatchBasicDirectThroughExpression(memory, registers, options = {}) {
  const s=dispatchBasicDirectNumericExpression(memory,registers,options);
  return s.pc===0x4c93?continueBasicExpression(memory,s,options):s;
}

// Pass a completed expression to PRINT's string/number selection.
export function dispatchBasicDirectToPrintValue(memory, registers, options = {}) {
  const s=dispatchBasicDirectThroughExpression(memory,registers,options);
  return s.pc===0x4a4e?dispatchBasicPrintValue(memory,s):s;
}

// Prepare a numeric PRINT result for final digit rendering.
export function dispatchBasicDirectToNumberFormat(memory, registers, options = {}) {
  const s=dispatchBasicDirectToPrintValue(memory,registers,options);
  return s.pc===0x3425?prepareBasicNumberFormat(memory,s,options):s;
}

// Prepare numeric text and yield to BIOS for the output-device status.
export function dispatchBasicDirectToOutputBios(memory, registers, options = {}) {
  const s=dispatchBasicDirectToNumberFormat(memory,registers,options);
  return s.pc===0x4a55?prepareBasicPrintOutput(memory,s,options):s;
}
