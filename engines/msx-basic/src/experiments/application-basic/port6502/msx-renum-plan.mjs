// RENUM planning only: this module never changes program lines or references.
// A caller must rewrite every supported line reference before committing.
const MAX_LINE=65529;

export function parseRenumParameters(text='') {
  if(typeof text!=='string')throw new TypeError('Expected RENUM parameters');
  const input=text.trim();
  if(!input)return {start:10,from:null,increment:10};
  if(input.endsWith(','))throw new SyntaxError('Trailing comma in RENUM');
  const fields=input.split(',');
  if(fields.length>3)throw new SyntaxError('Too many RENUM parameters');
  const values=fields.map(field=>{
    const value=field.trim();
    if(!value)return null;
    if(!/^\d+$/.test(value))throw new SyntaxError('Expected RENUM line number');
    const number=Number(value);
    if(!Number.isSafeInteger(number)||number>MAX_LINE)throw new RangeError('RENUM line number outside range');
    return number;
  });
  return {start:values[0]??10,from:values[1]??null,increment:values[2]??10};
}

export function planRenum(lineNumbers,params={start:10,from:null,increment:10}) {
  if(!Array.isArray(lineNumbers))throw new TypeError('Expected line number array');
  const {start,from,increment}=params;
  for(const n of [start,increment])if(!Number.isInteger(n)||n<0||n>MAX_LINE)throw new RangeError('RENUM parameter outside range');
  if(from!==null&&(!Number.isInteger(from)||from<0||from>MAX_LINE))throw new RangeError('RENUM old line outside range');
  let previous=-1, lastResult=-1, next=start;const mapping=new Map();
  for(const old of lineNumbers){
    if(!Number.isInteger(old)||old<0||old>MAX_LINE||old<=previous)throw new RangeError('Program line numbers must increase');
    const result=from!==null&&old<from?old:next;
    if(from===null||old>=from)next+=increment;
    if(result>MAX_LINE||result<=lastResult)throw new RangeError('RENUM changes line order or exceeds maximum');
    mapping.set(old,result);previous=old;lastResult=result;
  }
  return mapping;
}
