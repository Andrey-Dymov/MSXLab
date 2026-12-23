import { finishBasicFormatZero } from './basic-number-format-zero.mjs';
import { writeBasicIntegerFormatDigits } from './basic-integer-format-digits.mjs';
import { trimBasicFormattedNumber } from './basic-number-format-trim.mjs';
import { beginBasicFormatDigits } from './basic-number-format-digits-start.mjs';
import { finishBasicFormatExponent } from './basic-number-format-exponent.mjs';
import { finishBasicFormatDigits } from './basic-number-format-digits-finish.mjs';
import { getBasicNumberSign } from './basic-number-sign.mjs';
import { continueBasicNumberFormat } from './basic-number-format-tail.mjs';
import { beginBasicNumberFormat } from './basic-number-format-start.mjs';
import { convertBasicIntegerToSingle } from './basic-integer-to-single.mjs';
import { copyBasicEightBytesToDac } from './basic-eight-byte-to-dac.mjs';
// Prepare numeric formatting through integer conversion and zero normalization.
export function prepareBasicNumberFormat(memory, registers, options = {}) {
  let s={...registers};
  for(let i=0;i<16;i++){
    if(options.stopAt?.includes(s.pc)) return s;
    if([0x3425,0x3426,0x3042,0x3768,0x3772].includes(s.pc))s=beginBasicNumberFormat(memory,s);
    else if(s.pc===0x2fc8||s.pc===0x2fcb)s=convertBasicIntegerToSingle(memory,s,options);
    else if([0x345d,0x3477,0x3479,0x348f,0x3492,0x349a].includes(s.pc))s=trimBasicFormattedNumber(memory,s);
    else if(s.pc===0x36db)s=writeBasicIntegerFormatDigits(memory,s);
    else if(s.pc===0x34ef||s.pc===0x34f0)s=finishBasicFormatZero(memory,s);
    else if(s.pc===0x34a1)s=beginBasicFormatDigits(memory,s);
    else if(s.pc===0x368e)s=finishBasicFormatDigits(memory,s,options);
    else if(s.pc===0x34d6)s=finishBasicFormatExponent(memory,s);
    else if(s.pc===0x2ea1)s=getBasicNumberSign(memory,s);
    else if(s.pc===0x3433)s=continueBasicNumberFormat(memory,s);
    else if(s.pc===0x2c5c)s=copyBasicEightBytesToDac(memory,s);
    else return s;
  }
  throw new Error('BASIC number format exceeded stage limit');
}
