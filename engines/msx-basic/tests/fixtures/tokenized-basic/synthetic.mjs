// Original synthetic examples based on MSX BASIC serialized token definitions.
// A zero byte inside a numeric operand is NOT the end of a BASIC line.
const word = n => [n & 255, (n >>> 8) & 255];
function program(lines, base = 0x8001) {
  const out = [0xff]; let address = base;
  for (const [number, body] of lines) {
    const next = address + 2 + 2 + body.length + 1;
    out.push(...word(next), ...word(number), ...body, 0); address = next;
  }
  out.push(0, 0); return Uint8Array.from(out);
}
export const cases = [
  {name:'print-small', bytes:program([[10,[0x91,0x20,0x12,0xf1,0x12]],[20,[0x81]]]), lines:[{number:10,text:'PRINT 1+1'},{number:20,text:'END'}]},
  {name:'integer-zero-byte', bytes:program([[10,[0x91,0x20,0x1c,0x00,0x01]],[20,[0x81]]]), lines:[{number:10,text:'PRINT 256'},{number:20,text:'END'}]},
  {name:'quoted-token-byte', bytes:program([[10,[0x91,0x20,0x22,0x91,0x22]],[20,[0x81]]]), note:'0x91 внутри строки — данные, не токен PRINT'},
  {name:'line-reference', bytes:program([[10,[0x89,0x20,0x0e,0x14,0x00]],[20,[0x81]]]), lines:[{number:10,text:'GOTO 20'},{number:20,text:'END'}]},
  {name:'quoted-colon', bytes:program([[10,[0x91,0x20,0x22,0x41,0x3a,0x42,0x22]],[20,[0x81]]]), lines:[{number:10,text:'PRINT "A:B"'},{number:20,text:'END'}]},
  {name:'data-colon', bytes:program([[10,[0x84,0x20,0x22,0x41,0x3a,0x42,0x22,0x3a,0x91,0x20,0x12]],[20,[0x81]]]), lines:[{number:10,text:'DATA "A:B":PRINT 1'},{number:20,text:'END'}]},
  {name:'rem-colon', bytes:program([[10,[0x8f,0x20,0x41,0x3a,0x42]],[20,[0x81]]]), lines:[{number:10,text:'REM A:B'},{number:20,text:'END'}]},
  // Numeric rendering may include a type suffix; capture complete PAL LIST.
  {name:'single-bcd', bytes:program([[10,[0x91,0x20,0x1d,0x41,0x12,0x50,0x00]],[20,[0x81]]]), lines:[{number:10,text:'PRINT 1.25'},{number:20,text:'END'}]},
  {name:'double-bcd', bytes:program([[10,[0x91,0x20,0x1f,0x41,0x12,0x34,0x56,0x78,0,0,0]],[20,[0x81]]]), lines:[{number:10,text:'PRINT 1.2345678'},{number:20,text:'END'}]},
];
export const malformed = [
  {name:'missing-marker',bytes:Uint8Array.of(0x00,0x00,0x00)},
  {name:'truncated-link',bytes:Uint8Array.of(0xff,0x01)},
  {name:'missing-terminator',bytes:Uint8Array.of(0xff,0x06,0x80,0x0a,0x00,0x81,0,0)},
];
// Saved links may be stale; do not assume rejection without ROM verification.
export const staleLinks = [{name:'backward-saved-link',bytes:Uint8Array.of(0xff,0x01,0x80,0x0a,0x00,0x81,0,0,0)}];
