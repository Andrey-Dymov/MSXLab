import type {Instruction} from './disassemble';
export type DataAccess='read'|'write'|'address';
export interface DataReference {address:number;access:DataAccess}
/** Only statically proved addresses. Loading a pointer is a reference, not a read. */
export function graphDataReferences(row:Instruction,pointers:Record<string,number>):DataReference[]{
 const text=row.text,result:DataReference[]=[];
 const literal=/^LD (HL|DE|BC|IX|IY),\$?([0-9A-F]{4})$/.exec(text);
 if(literal){pointers[literal[1]]=parseInt(literal[2],16);return [{address:pointers[literal[1]],access:'address'}];}
 const memory=/\((?:\$?([0-9A-F]{4})|(HL|DE|BC|IX|IY)(?:([+-])([0-9A-F]{2}))?)\)/.exec(text);
 if(memory&&!/^(JP|IN|OUT)\b/.test(text)){
  const base=memory[1]?parseInt(memory[1],16):pointers[memory[2]];
  if(base!==undefined){const address=(base+(memory[4]?parseInt(memory[4],16)*(memory[3]==='-'?-1:1):0))&65535;
   const operand=text.slice(text.indexOf(' ')+1);
   if(/^LD\b/.test(text))result.push({address,access:operand.startsWith('(')?'write':'read'});
   else if(/^(INC|DEC|RLC|RRC|RL|RR|SLA|SRA|SLL|SRL|SET|RES)\b/.test(text)){result.push({address,access:'read'},{address,access:'write'});}
   else if(/^(ADD|ADC|SUB|SBC|AND|OR|XOR|CP|BIT)\b/.test(text))result.push({address,access:'read'});
  }
 }
 if(/^(LDI|LDIR|LDD|LDDR)$/.test(text)){if(pointers.HL!==undefined)result.push({address:pointers.HL,access:'read'});if(pointers.DE!==undefined)result.push({address:pointers.DE,access:'write'});delete pointers.HL;delete pointers.DE;delete pointers.BC;}
 if(/^(CPI|CPIR|CPD|CPDR)$/.test(text)){if(pointers.HL!==undefined)result.push({address:pointers.HL,access:'read'});delete pointers.HL;}
 // Invalidate values modified by instructions; never use live CPU registers as static evidence.
 const step=/^(INC|DEC) (HL|DE|BC|IX|IY)$/.exec(text);
 if(step&&pointers[step[2]]!==undefined)pointers[step[2]]=(pointers[step[2]]+(step[1]==='INC'?1:-1))&65535;
 else {
  const dest=/^(?:LD|POP|ADD|ADC|SBC|INC|DEC|IN|RLC|RRC|RL|RR|SLA|SRA|SLL|SRL|RES|SET) (HL|DE|BC|IX|IY|[BCDEHL]|IX[HL]|IY[HL])(?:,|$)/.exec(text);
  if(dest){const pairs:Record<string,string>={B:'BC',C:'BC',D:'DE',E:'DE',H:'HL',L:'HL',IXH:'IX',IXL:'IX',IYH:'IY',IYL:'IY'};delete pointers[pairs[dest[1]]||dest[1]];}
 }
 if(row.target!==undefined||/^EX(?:X|\b)|^DJNZ\b/.test(text))for(const key of Object.keys(pointers))delete pointers[key];
 return result;
}
