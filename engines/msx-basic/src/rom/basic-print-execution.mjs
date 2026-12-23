import { beginBasicRealToInteger } from './basic-real-to-integer-start.mjs';
import { convertBasicRealIntegerDigits } from './basic-real-to-integer-digits.mjs';
import { negateBasicInteger } from './basic-integer-negate.mjs';
import { dispatchBasicTypeConversion } from './basic-type-conversion-dispatch.mjs';
import { stepBasicTableJumpOrSign } from './basic-table-jump-sign.mjs';
import { beginBasicToSingle } from './basic-to-single-start.mjs';
import { convertBasicIntegerToSingle } from './basic-integer-to-single.mjs';
import { scanBasicGcArrays } from './basic-string-gc-arrays.mjs';
import { moveBasicGcString } from './basic-string-gc-move.mjs';
import { readBasicFourBytes } from './basic-read-four-bytes.mjs';
import { moveBasicMemoryBackward } from './basic-memory-move-backward.mjs';
import { beginBasicStringGarbageCollection } from './basic-string-gc-start.mjs';
import { scanBasicGcVariables } from './basic-string-gc-variables.mjs';
import { inspectBasicGcDescriptor } from './basic-string-gc-descriptor.mjs';
import { stepBasicStringCopyAllocation } from './basic-string-copy-allocation.mjs';
import { allocateBasicStringSpace } from './basic-string-allocate.mjs';
import { copyBasicStringBytes } from './basic-string-copy-bytes.mjs';
import { makeTemporaryStringDescriptor } from './temporary-string-descriptor.mjs';
import { stepBasicLetString } from './basic-let-string.mjs';
import { freeBasicString } from './free-basic-string.mjs';
import { stepBasicLetAssignment } from './basic-let-assignment.mjs';
import { dispatchBasicFunctionStatement } from './basic-function-statement-dispatch.mjs';
import { stepBasicWidth } from './basic-width.mjs';
import { checkBasicSyntaxCharacter } from './basic-syntax-character.mjs';
import { beginBasicToInteger } from './basic-to-integer-start.mjs';
import { stepBasicByteOperand } from './basic-byte-operand.mjs';
import { stepBasicPrintTabSpc } from './basic-print-tab-spc.mjs';
import { stepBasicPrintSpaces } from './basic-print-spaces.mjs';
import { stepBasicPrintComma } from './basic-print-comma.mjs';
import { continueBasicExpression } from './basic-expression-flow.mjs';
import { dispatchBasicPrintValue } from './basic-print-value-dispatch.mjs';
import { prepareBasicNumberFormat } from './basic-number-format-flow.mjs';
import { prepareBasicPrintOutput } from './basic-print-output-flow.mjs';
import { dispatchBasicDirectToOutputBios } from './basic-direct-dispatch-flow.mjs';
import { checkBasicPrintLineFit } from './basic-print-line-fit.mjs';
import { beginBasicPrintTextOutput } from './basic-print-text-output.mjs';
import { setupBasicStringOutput } from './setup-basic-string-output.mjs';
import { stepBasicStringOutput } from './basic-string-output.mjs';
import { continueBasicPrintAfterOutput } from './basic-print-after-output.mjs';
import { beginBasicPrint } from './basic-print-start.mjs';
import { stepBasicNewlineOutput } from './basic-newline-output.mjs';
import { continueBasicPrintSemicolon } from './basic-print-semicolon.mjs';
import { restoreScreenOutput } from './restore-screen-output.mjs';
import { resetBasicOutputPosition } from './reset-basic-output-position.mjs';

// Run transferred BASIC routines until a BIOS/hook call or unported entry.
// The caller executes the machine-owned call and passes its resulting state back.
export function runBasicPrintExecution(memory, registers, options = {}) {
  let s={...registers};
  for(let i=0;i<1024;i++) {
    if(options.stopAt?.includes(s.pc)) return s;
    switch(s.pc) {
      case 0x6d4b: s=dispatchBasicDirectToOutputBios(memory,s,options); break;
      case 0x0008: case 0x558c: s=checkBasicSyntaxCharacter(memory,s,options); break;
      case 0x517a: case 0x5187: s=dispatchBasicTypeConversion(memory,s); break;
      case 0x4f41: s=stepBasicTableJumpOrSign(memory,s); break;
      case 0x2fb2: s=beginBasicToSingle(memory,s); break;
      case 0x2fc8: case 0x2fcb: case 0x2fcc: s=convertBasicIntegerToSingle(memory,s,options); break;
      case 0x2f92: case 0x2f95: case 0x305d: case 0x30ba: s=beginBasicRealToInteger(memory,s); break;
      case 0x3074: case 0x30b3: case 0x30b6: s=convertBasicRealIntegerDigits(memory,s); break;
      case 0x3221: case 0x322b: case 0x3231: case 0x3236: s=negateBasicInteger(memory,s); break;
      case 0x2f99: case 0x2f9c: case 0x2f9e: s=continueBasicExpression(memory,s,options); break;
      case 0x2f8a: s=beginBasicToInteger(memory,s); break;
      case 0x51ad: case 0x51c6: s=dispatchBasicFunctionStatement(memory,s); break;
      case 0xff7f: case 0xff84: { const entry=s.pc; s=continueBasicExpression(memory,s,options); if(s.pc===entry)return s; break; }
      case 0x51c9: case 0x51cc: case 0x51cf: case 0x51ea: case 0x5200: case 0x5201: s=stepBasicWidth(memory,s); break;
      case 0x520e: case 0x520f: case 0x5212: case 0x5216: case 0x521b: case 0x521c: case 0x521f: case 0x5222: s=stepBasicByteOperand(memory,s,options); break;
      case 0x6611: case 0x6617: case 0x661e: case 0x6623: case 0x6625: case 0x6627: s=stepBasicStringCopyAllocation(memory,s); break;
      case 0x2edf: s=readBasicFourBytes(memory,s); break;
      case 0x6250: case 0x6253: s=moveBasicMemoryBackward(memory,s,options); break;
      case 0x66fa: case 0x6719: case 0x671a: case 0x6727: case 0x6737: s=scanBasicGcArrays(memory,s,options); break;
      case 0x6763: case 0x677d: s=moveBasicGcString(memory,s); break;
      case 0x66b6: case 0x66b9: case 0x66c7: s=beginBasicStringGarbageCollection(memory,s); break;
      case 0x66e1: case 0x66f3: case 0x66f4: s=scanBasicGcVariables(memory,s,options); break;
      case 0x6742: case 0x6743: s=inspectBasicGcDescriptor(memory,s); break;
      case 0x668e: case 0x6690: s=allocateBasicStringSpace(memory,s); break;
      case 0x662a: s={...s,...makeTemporaryStringDescriptor(memory,s)}; break;
      case 0x67c7: case 0x67c8: s=copyBasicStringBytes(memory,s); break;
      case 0x48b0: case 0x48d1: case 0x48d2: case 0x48d3: case 0x48d6: case 0x48da: case 0x48dd: s=stepBasicLetString(memory,s); break;
      case 0x67ee: if(!options.onFreeHook && memory.read(0xff9d)!==0xc9) return s; s=freeBasicString(memory,s,options); break;
      case 0x4880: case 0x4883: case 0x4885: case 0x4891: case 0x4892: case 0x4893: case 0x489e: case 0x48a1: case 0x48ab: case 0x48de: case 0x48e1: s=stepBasicLetAssignment(memory,s); break;
      case 0x5ea4: case 0x2ef3: s=continueBasicExpression(memory,s,options); break;
      case 0x513f: case 0x5141: case 0x5153: case 0x5156: case 0x516a: case 0x501d: case 0x51a1: case 0x51a3: case 0x5193: case 0x5024: case 0x5027: case 0x5033: case 0x5036: case 0x503e: case 0x0010: case 0x500e: case 0x5011: case 0x5014: case 0x5017: case 0x4ff4: case 0x5007: case 0x5423: case 0x5426: case 0x5429: case 0x542c: case 0x542f: case 0x5432: case 0x5436: case 0x5439: case 0x5442: case 0x5445: case 0x5449: case 0x5452: case 0x545c: case 0x4c64: case 0x4ce4: case 0x4ce6: case 0x4d08: s=continueBasicExpression(memory,s,options); break;
      case 0x4a4e: s=dispatchBasicPrintValue(memory,s); break;
      case 0x3425: s=prepareBasicNumberFormat(memory,s,options); break;
      case 0x4a55: s=prepareBasicPrintOutput(memory,s,options); break;
      case 0x4a64: case 0x4a86: s=checkBasicPrintLineFit(memory,s); break;
      case 0x4a89: s=beginBasicPrintTextOutput(memory,s,options); break;
      case 0x667b: s=setupBasicStringOutput(memory,s,options); break;
      case 0x6681: case 0x6682: case 0x6686: case 0x668b: s=stepBasicStringOutput(memory,s); break;
      case 0x4a8c: case 0x4a8d: case 0x4a90: s=continueBasicPrintAfterOutput(memory,s); break;
      case 0x4a94: case 0x4a97: case 0x4aa1: case 0x4ab9: case 0x4abc: case 0x4abf: s=stepBasicPrintComma(memory,s); break;
      case 0x4ac6: case 0x4aca: case 0x4acc: case 0x4add: case 0x4aef: s=stepBasicPrintTabSpc(memory,s); break;
      case 0x4af3: case 0x4af5: case 0x4af8: s=stepBasicPrintSpaces(memory,s); break;
      case 0x4afa: s=continueBasicPrintSemicolon(memory,s,options); break;
      case 0x4a29: case 0x4a2e: s=beginBasicPrint(memory,s,options); break;
      case 0x4aff:
        if(!options.onFinishInputHook && memory.read(0xff5c)!==0xc9) return s;
        s=restoreScreenOutput(memory,s,options); break;
      case 0x7328: case 0x732b: case 0x732e: s=stepBasicNewlineOutput(memory,s); break;
      case 0x7331: case 0x7334: s=resetBasicOutputPosition(memory,s); break;
      default: return s;
    }
  }
  throw new Error('BASIC PRINT execution exceeded stage limit');
}
