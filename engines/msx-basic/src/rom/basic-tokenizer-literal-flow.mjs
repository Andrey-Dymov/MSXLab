import { beginBasicToInteger } from './basic-to-integer-start.mjs';
import { beginBasicRealToInteger } from './basic-real-to-integer-start.mjs';
import { convertBasicRealIntegerDigits } from './basic-real-to-integer-digits.mjs';
import { negateBasicInteger } from './basic-integer-negate.mjs';
import { stepBasicDoubleToSingle } from './basic-double-to-single.mjs';
import { storeBasicIntegerDac } from './basic-store-integer-dac.mjs';
import { convertBasicNumberOverflow } from './basic-number-overflow-convert.mjs';
import { stepBasicNumberRealFinish } from './basic-number-real-finish.mjs';
import { compareBasicSingle } from './basic-single-compare.mjs';
import { negateBasicNumber } from './basic-number-negate.mjs';
import { roundBasicDecimal } from './basic-decimal-round.mjs';
import { stepBasicNumberExponent } from './basic-number-exponent.mjs';
import { stepBasicTableJumpOrSign } from './basic-table-jump-sign.mjs';
import { bridgeBasicNumericConversion } from './basic-numeric-conversion-bridge.mjs';
import { prepareBasicSingleBinary } from './basic-single-binary-setup.mjs';
import { appendBasicRealDigit } from './basic-number-real-digit.mjs';
import { beginBasicToSingle } from './basic-to-single-start.mjs';
import { convertBasicIntegerToSingle } from './basic-integer-to-single.mjs';
import { stepBasicNumberFraction } from './basic-number-fraction.mjs';
import { startBasicTokenizer } from './start-basic-tokenizer.mjs';
import { stepBasicTokenizerBoundary } from './basic-tokenizer-boundaries.mjs';
import { classifyBasicTokenCharacter } from './basic-tokenizer-classify.mjs';
import { stepBasicTokenizerLiteral } from './basic-tokenizer-literal.mjs';
import { beginBasicNormalToken } from './basic-tokenizer-normal-start.mjs';
import { selectBasicKeywordTable } from './basic-keyword-table-start.mjs';
import { scanBasicKeyword } from './basic-keyword-scan.mjs';
import { processBasicKeywordMatch } from './basic-keyword-match-result.mjs';
import { classifyBasicStatementToken } from './basic-statement-token-classify.mjs';
import { outputBasicStatementToken } from './basic-statement-token-output.mjs';
import { processBasicApostropheToken } from './basic-apostrophe-token.mjs';
import { finishBasicIntegerNumber } from './basic-number-finish-integer.mjs';
import { dispatchBasicNumberSuffix } from './basic-number-suffix-dispatch.mjs';
import { accumulateBasicIntegerDigit } from './basic-number-digit-integer.mjs';
import { beginBasicNumberDigit } from './basic-number-digit-start.mjs';
import { beginBasicNumberParsing } from './basic-number-parser-start.mjs';
import { processBasicNumericToken } from './basic-numeric-token.mjs';
import { processBasicTokenizerLineNumber } from './basic-tokenizer-line-number.mjs';
import { tokenizeBasicCallName } from './basic-call-tokenizer.mjs';
import { processBasicUnrecognizedToken } from './basic-unrecognized-token.mjs';
import { processBasicSpecialCharacter } from './basic-special-character-token.mjs';
import { parseBasicRadixNumber } from './basic-radix-number.mjs';
import { tokenizeBasicRadixNumber } from './basic-radix-token.mjs';
import { classifyBasicRadixPrefix } from './basic-radix-prefix.mjs';
// Compose translated tokenizer stages; stops at unported statement/number
// handling, a machine hook, an error or the caller.
export function tokenizeBasicLiteralFlow(memory, registers, options = {}) {
  let s=registers.pc===0x42b2?startBasicTokenizer(memory,registers,options):{...registers};
  const maxSteps=options.maxSteps??65536;
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const hook=(address,callback,ret)=>{
    if(callback)callback(memory,s);else if(memory.read(address)!==0xc9)return false;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==ret)throw new Error('Tokenizer hook changed its return address');return true;
  };
  for(let i=0;i<maxSteps;i++){
    if(options.stopAt?.includes(s.pc))return s;
    if([0x42bc,0x42c2,0x42c6].includes(s.pc))s=stepBasicTokenizerBoundary(memory,s);
    else if(s.pc===0x42d9)s=classifyBasicTokenCharacter(memory,s);
    else if(s.pc===0x42e9||s.pc===0x4316||s.pc===0x4318)s=stepBasicTokenizerLiteral(memory,s,options);
    else if(s.pc===0x4326)s=beginBasicNormalToken(memory,s);
    else if(s.pc===0xff25){if(!hook(0xff25,options.onKeywordStartHook,0x4356))return s;}
    else if(s.pc===0x4356)s=selectBasicKeywordTable(memory,s);
    else if(s.pc===0x4366)s=scanBasicKeyword(memory,s,options);
    else if(s.pc===0xff2a){if(!hook(0xff2a,options.onKeywordMatchHook,0x437f))return s;}
    else if(s.pc===0x437f)s=processBasicKeywordMatch(memory,s);
    else if([0x43a2,0x43a3,0x43a7,0x43c8].includes(s.pc))s=classifyBasicStatementToken(memory,s,options);
    else if(s.pc===0xff2f){if(!hook(0xff2f,options.onStatementTokenHook,0x43a7))return s;}
    else if(s.pc===0x43cc||s.pc===0x43dd)s=outputBasicStatementToken(memory,s);
    else if(s.pc===0x43e0)s=tokenizeBasicCallName(memory,s,options);
    else if(s.pc===0x4406)s=processBasicApostropheToken(memory,s);
    else if(s.pc===0x28){const ret=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);if(ret===0x33a9)s=accumulateBasicIntegerDigit(memory,s);else if(ret===0x32d8)s=stepBasicNumberExponent(memory,s,options);else return s;}
    else if([0x334f,0x3358,0x3362,0x3370,0x3371,0x3374,0x3377,0x337e,0x3382].includes(s.pc))s=stepBasicNumberFraction(memory,s,options);
    else if([0x32f9,0x3300,0x3302].includes(s.pc))s=stepBasicNumberExponent(memory,s,options);
    else if(s.pc===0x4f47)s=stepBasicTableJumpOrSign(memory,s);
    else if(s.pc===0x303a)s=bridgeBasicNumericConversion(memory,s);
    else if(s.pc===0x3042)s=prepareBasicSingleBinary(memory,s);
    else if([0x3053,0x2fbd,0x3752,0x2fc0].includes(s.pc))s=stepBasicDoubleToSingle(memory,s);
    else if([0x2f99,0x2f9c,0x2f9e].includes(s.pc))s=storeBasicIntegerDac(memory,s);
    else if(s.pc===0x2f8a)s=beginBasicToInteger(memory,s);
    else if([0x2f92,0x2f95,0x305d,0x30ba].includes(s.pc))s=beginBasicRealToInteger(memory,s);
    else if([0x3074,0x30b3,0x30b6].includes(s.pc))s=convertBasicRealIntegerDigits(memory,s);
    else if([0x3221,0x322b,0x3231,0x3236].includes(s.pc))s=negateBasicInteger(memory,s);
    else if(s.pc===0x2fb2)s=beginBasicToSingle(memory,s);
    else if([0x2fc8,0x2fcb,0x2fcc].includes(s.pc))s=convertBasicIntegerToSingle(memory,s,options);
    else if(s.pc===0x33ce)s=convertBasicNumberOverflow(memory,s);
    else if(s.pc===0x33d1)s=appendBasicRealDigit(memory,s);
    else if(s.pc===0x32b7)s=dispatchBasicNumberSuffix(memory,s,options);
    else if([0x331e,0x3334,0x3339].includes(s.pc))s=finishBasicIntegerNumber(memory,s);
    else if([0x3322,0x334c,0x2fa2,0x2fab,0x3346,0x3347,0x334a,0x3297].includes(s.pc))s=stepBasicNumberRealFinish(memory,s);
    else if(s.pc===0x2f21)s=compareBasicSingle(memory,s);
    else if(s.pc===0x2e86||s.pc===0x2e8d)s=negateBasicNumber(memory,s);
    else if(s.pc===0x273c||s.pc===0x2741)s=roundBasicDecimal(memory,s);
    else if(s.pc===0x3386||s.pc===0x339d)s=beginBasicNumberDigit(memory,s);
    else if(s.pc===0x3299||s.pc===0x32b3)s=beginBasicNumberParsing(memory,s,options);
    else if(s.pc===0x4457||s.pc===0x445d)s=processBasicNumericToken(memory,s);
    else if([0x441d,0x442c,0x443a,0x4449,0x444b,0x4450].includes(s.pc))s=processBasicTokenizerLineNumber(memory,s,options);
    else if([0x44a2,0x44fa,0x4509].includes(s.pc))s=processBasicSpecialCharacter(memory,s,options);
    else if(s.pc===0x44eb||s.pc===0x44ee)s=processBasicUnrecognizedToken(memory,s);
    else if(s.pc===0xff34){if(!hook(0xff34,options.onUnrecognizedTokenHook,0x44ee))return s;}
    else if(s.pc===0x4eb8)s=parseBasicRadixNumber(memory,s,options);
    else if(s.pc===0x44d2)s=tokenizeBasicRadixNumber(memory,s,options);
    else if(s.pc===0x44b4)s=classifyBasicRadixPrefix(memory,s,options);
    else return s;
  }
  throw new Error('BASIC tokenizer exceeded maxSteps');
}
