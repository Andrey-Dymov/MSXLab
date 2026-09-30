// DUAD's actual CB/ED tables, including its unsupported opcodes and spelling quirks.
const registers = ['B','C','D','E','H','L','(HL)','A'];
const registerPairs = ['BC','DE','HL','SP'];
const rotations = ['RLC','RRC','RL','RR','SLA','SRA',null,'SRL'];
export const edExactOpcodes = [0x44,0x45,0x46,0x47,0x4d,0x4f,0x56,0x57,0x5e,0x5f,0x67,0x67,0xa0,0xa1,0xa2,0xa3,0xa8,0xa9,0xaa,0xab,0xb0,0xb1,0xb2,0xb3,0xb8,0xb9,0xba,0xbb];
export const edExactTexts = ['NEG','RETN','IM\t0','LD\tI,A','RETI','LD\tR,A','IM\t1','LD\tA,I','IM\t2','LD\tA,R','RRD','RLD','LDI','CPI','INI','OUTI','LDD','CPD','IND','OUTD','LDIR','CPIT','INIR','OTIR','LDDR','CPDR','INDR','OTDR'];
export function hexLiteral(value, width) {
  let s = (value & (width === 2 ? 255 : 65535)).toString(16).toUpperCase().padStart(width,'0');
  if (s[0] >= 'A' && s[0] <= 'F') s = '0' + s;
  return s + 'H';
}
function unsupported(prefix, ctx) {
  const byte = ctx.formatByte ? ctx.formatByte(prefix) : hexLiteral(prefix,2);
  return {text:'DEFB\t'+byte, length:1, supported:false};
}
/** ctx.read() reads bytes after the CB prefix. Original SLL is unsupported. */
export function decodeCB(ctx) { return decodeCBOpcode(ctx.read() & 255, ctx); }
/** Variant for indexed-prefix callers that have already read the CB opcode. */
export function decodeCBOpcode(opcode, ctx = {}) {
  opcode &= 255;
  const x = opcode >>> 6, y = (opcode >>> 3) & 7, z = opcode & 7;
  if (x === 0 && y === 6) return unsupported(ctx.prefix ?? 0xcb,ctx);
  const text = x === 0 ? rotations[y]+'\t'+registers[z] : ['','BIT','RES','SET'][x]+'\t'+y+','+registers[z];
  return {text,length:2,supported:true};
}
/** ctx.read() reads bytes after ED, plus little-endian address for ED43/etc.
 * Unsupported forms return length1 even though the second byte was inspected.
 */
export function decodeED(ctx) {
  const opcode = ctx.read() & 255;
  const exact = edExactOpcodes.indexOf(opcode);
  if (exact >= 0) return {text:edExactTexts[exact],length:2,supported:true};
  const x = opcode >>> 6, y = (opcode >>> 3) & 7, z = opcode & 7;
  if (x !== 1) return unsupported(ctx.prefix ?? 0xed,ctx);
  if (z === 0 || z === 1) {
    if (y === 6) return unsupported(ctx.prefix ?? 0xed,ctx);
    return {text:z===0?'IN\t'+registers[y]+',(C)':'OUT\t(C),'+registers[y],length:2,supported:true};
  }
  if (z === 2) {
    // AA07 is ADC,SBC (the original program reverses the real Z80 mapping).
    return {text:['ADC','SBC'][y&1]+'\tHL,'+registerPairs[y>>>1],length:2,supported:true};
  }
  if (z === 3) {
    const address = (ctx.read() & 255) | ((ctx.read() & 255) << 8);
    const value = ctx.formatAddress ? ctx.formatAddress(address,{kind:'memory'}) : hexLiteral(address,4);
    const reg = registerPairs[y>>>1];
    return {text:'LD\t'+((y&1)?reg+',('+value+')':'('+value+'),'+reg),length:4,supported:true};
  }
  return unsupported(ctx.prefix ?? 0xed,ctx);
}
