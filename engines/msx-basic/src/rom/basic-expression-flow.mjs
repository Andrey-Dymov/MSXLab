import { convertBasicIntegerToSingle } from './basic-integer-to-single.mjs';
import { dispatchBasicSingleOperation } from './basic-single-operation-dispatch.mjs';
import { beginBasicToSingle } from './basic-to-single-start.mjs';
import { negateBasicNumber } from './basic-number-negate.mjs';
import { negateBasicInteger } from './basic-integer-negate.mjs';
import { analyzeBasicString } from './analyze-basic-string.mjs';
import { pushStringDescriptor } from './push-string-descriptor.mjs';
import { moveBasicMemoryBackward } from './basic-memory-move-backward.mjs';
import { finishBasicVariableSearch } from './basic-variable-search-result.mjs';
import { searchBasicVariables } from './basic-variable-search.mjs';
import { selectBasicVariableType } from './basic-variable-type-select.mjs';
import { scanBasicVariableName } from './basic-variable-name-scan.mjs';
import { stepBasicCopyNumericValue } from './basic-copy-numeric-value.mjs';
import { stepBasicVariableValue } from './basic-variable-value.mjs';
import { stepBasicVarptr } from './basic-varptr.mjs';
import { dispatchBasicSystemFunction } from './basic-system-function-dispatch.mjs';
import { stepBasicErrorNumberLine } from './basic-error-number-line.mjs';
import { prepareBasicByteToDac } from './basic-byte-to-dac.mjs';
import { storeBasicIntegerDac } from './basic-store-integer-dac.mjs';
import { dispatchBasicExpressionSpecial } from './basic-expression-special-dispatch.mjs';
import { stepBasicParenthesizedExpression } from './basic-parenthesized-expression.mjs';
import { checkBasicSyntaxCharacter } from './basic-syntax-character.mjs';
import { dispatchBasicNumericOperation } from './basic-expression-operation-dispatch.mjs';
import { addBasicIntegers } from './basic-integer-add.mjs';
import { beginBasicExpression } from './basic-expression-start.mjs';
import { beginBasicExpressionFactor } from './basic-expression-factor-start.mjs';
import { resolveBasicNumericFactor } from './basic-numeric-factor.mjs';
import { classifyBasicExpressionOperator } from './basic-expression-operator-classify.mjs';
import { selectBasicExpressionPrecedence } from './basic-expression-precedence.mjs';
import { saveBasicExpressionOperand } from './basic-expression-operand-save.mjs';
// Connect transferred expression stages; arithmetic execution remains a boundary.
export function continueBasicExpression(memory, registers, options = {}) {
  let s={...registers};const hooks=new Map([[0xffa2,[options.onVariableHook,0x5eac]],[0xff70,[options.onEvaluateHook,0x4ddc]],[0xff66,[options.onExpressionHook,0x4c70]],[0xff6b,[options.onPriorityHook,0x4ca9]]]);
  for(let i=0;i<65536;i++){
    if(hooks.has(s.pc)){const [callback,ret]=hooks.get(s.pc);if(callback)callback(memory,s);else if(memory.read(s.pc)!==0xc9)return s;s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;if(s.pc!==ret)throw new Error('Expression hook changed return address');continue;}
    if([0x4c64,0x4c65,0x4c67,0x4c6d,0x4c70].includes(s.pc))s=beginBasicExpression(memory,s);
    else if([0x6635,0x6636,0x6638,0x6639].includes(s.pc))s=analyzeBasicString(memory,s,options);
    else if(s.pc===0x6654||s.pc===0x6658)s=pushStringDescriptor(memory,s);
    else if(s.pc===0x0008||s.pc===0x558c)s=checkBasicSyntaxCharacter(memory,s,options);
    else if([0x4c62,0x4e87,0x4e8a,0x4e8c,0x4e8d,0x4e92,0x4e99].includes(s.pc))s=stepBasicParenthesizedExpression(memory,s);
    else if([0x4d79,0x4d9a,0x4d9d,0x4d9f].includes(s.pc))s=dispatchBasicSingleOperation(memory,s);
    else if(s.pc===0x2fb2)s=beginBasicToSingle(memory,s);
    else if([0x2fc8,0x2fcb,0x2fcc].includes(s.pc))s=convertBasicIntegerToSingle(memory,s,options);
    else if(s.pc===0x2e86)s=negateBasicNumber(memory,s);
    else if([0x3221,0x322b,0x3231,0x3236].includes(s.pc))s=negateBasicInteger(memory,s);
    else if([0x4dfd,0x4e05,0x4e07,0x4e13].includes(s.pc))s=stepBasicErrorNumberLine(memory,s,options);
    else if(s.pc===0x4fcf||s.pc===0x4fd1)s=prepareBasicByteToDac(memory,s);
    else if([0x2f99,0x2f9c,0x2f9e].includes(s.pc))s=storeBasicIntegerDac(memory,s);
    else if([0x4e41,0x4e42,0x4e44,0x4e4b,0x4e4f,0x4e53,0x4e56,0x4e58,0x4e62].includes(s.pc))s=stepBasicVarptr(memory,s,options);
    else if([0x2eef,0x2ef2,0x2ef3,0x2ef7,0x2efe,0x2f05,0x2f08,0x2f0d,0x2f10,0x2f13].includes(s.pc))s=stepBasicCopyNumericValue(memory,s);
    else if(s.pc===0x6250||s.pc===0x6253)s=moveBasicMemoryBackward(memory,s,options);
    else if([0x5f5d,0x5f60,0x5f61,0x5f66,0x5f76,0x5f8d,0x5f96,0x5fa4,0x5fa7,0x5fb8].includes(s.pc))s=finishBasicVariableSearch(memory,s);
    else if([0x5f08,0x5f23,0x5f36,0x5f3a,0x5f52].includes(s.pc))s=searchBasicVariables(memory,s,options);
    else if(s.pc===0x5ec5)s=selectBasicVariableType(memory,s,options);
    else if([0x5ea4,0x5ea9,0x5eac].includes(s.pc))s=scanBasicVariableName(memory,s,options);
    else if([0x4e9b,0x4e9e,0x4ea7].includes(s.pc))s=stepBasicVariableValue(memory,s);
    else if(s.pc===0x4e15||s.pc===0x4e64)s=dispatchBasicSystemFunction(memory,s);
    else if(s.pc===0x4ddc)s=dispatchBasicExpressionSpecial(memory,s);
    else if(s.pc===0x4dc7)s=beginBasicExpressionFactor(memory,s,options);
    else if(s.pc===0x46b8)s=resolveBasicNumericFactor(memory,s,options);
    else if(s.pc===0x4c73||s.pc===0x4c76)s=classifyBasicExpressionOperator(memory,s);
    else if(s.pc===0x4c93)s=selectBasicExpressionPrecedence(memory,s);
    else if(s.pc===0x4d22)s=dispatchBasicNumericOperation(memory,s);
    else if(s.pc===0x3172)s=addBasicIntegers(memory,s);
    else if(s.pc===0x4ca9)s=saveBasicExpressionOperand(memory,s);
    else return s;
  }
  throw new Error('BASIC expression exceeded stage limit');
}
