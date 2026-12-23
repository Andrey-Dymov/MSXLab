import { startBasicTokenizer } from './start-basic-tokenizer.mjs';
import { stepBasicTokenizerBoundary } from './basic-tokenizer-boundaries.mjs';
import { classifyBasicTokenCharacter } from './basic-tokenizer-classify.mjs';
import { stepBasicTokenizerLiteral } from './basic-tokenizer-literal.mjs';
import { beginBasicNormalToken } from './basic-tokenizer-normal-start.mjs';
import { selectBasicKeywordTable } from './basic-keyword-table-start.mjs';
import { scanBasicKeyword } from './basic-keyword-scan.mjs';
import { processBasicKeywordMatch } from './basic-keyword-match-result.mjs';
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
    if([0x42bc,0x42c2,0x42c6].includes(s.pc))s=stepBasicTokenizerBoundary(memory,s);
    else if(s.pc===0x42d9)s=classifyBasicTokenCharacter(memory,s);
    else if(s.pc===0x42e9||s.pc===0x4316)s=stepBasicTokenizerLiteral(memory,s,options);
    else if(s.pc===0x4326)s=beginBasicNormalToken(memory,s);
    else if(s.pc===0xff25){if(!hook(0xff25,options.onKeywordStartHook,0x4356))return s;}
    else if(s.pc===0x4356)s=selectBasicKeywordTable(memory,s);
    else if(s.pc===0x4366)s=scanBasicKeyword(memory,s,options);
    else if(s.pc===0xff2a){if(!hook(0xff2a,options.onKeywordMatchHook,0x437f))return s;}
    else if(s.pc===0x437f)s=processBasicKeywordMatch(memory,s);
    else return s;
  }
  throw new Error('BASIC tokenizer exceeded maxSteps');
}
