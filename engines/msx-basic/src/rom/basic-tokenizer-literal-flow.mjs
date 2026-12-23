import { startBasicTokenizer } from './start-basic-tokenizer.mjs';
import { stepBasicTokenizerBoundary } from './basic-tokenizer-boundaries.mjs';
import { classifyBasicTokenCharacter } from './basic-tokenizer-classify.mjs';
import { stepBasicTokenizerLiteral } from './basic-tokenizer-literal.mjs';
// Compose translated tokenizer stages. Stops at $4326 (normal token parsing),
// a machine hook, an error or the caller; no invented keyword parser is used.
export function tokenizeBasicLiteralFlow(memory, registers, options = {}) {
  let s=registers.pc===0x42b2?startBasicTokenizer(memory,registers,options):{...registers};
  const maxSteps=options.maxSteps??65536;
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  for(let i=0;i<maxSteps;i++){
    if([0x42bc,0x42c2,0x42c6].includes(s.pc))s=stepBasicTokenizerBoundary(memory,s);
    else if(s.pc===0x42d9)s=classifyBasicTokenCharacter(memory,s);
    else if(s.pc===0x42e9||s.pc===0x4316)s=stepBasicTokenizerLiteral(memory,s,options);
    else return s;
  }
  throw new Error('BASIC tokenizer exceeded maxSteps');
}
