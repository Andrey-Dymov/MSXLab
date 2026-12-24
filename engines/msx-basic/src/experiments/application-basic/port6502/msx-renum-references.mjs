// RENUM reference rewriting for the internal, tokenized BASIC line body.
// This is a preparatory helper; callers must preserve program memory until a
// full program can be validated and atomically replaced.
import {TOKENS} from './tables.mjs';

export function rewriteRenumReferences(body,mapping,{extendedReferences=false}={}) {
  if(!(body instanceof Uint8Array)||!(mapping instanceof Map))throw new TypeError('Expected line bytes and a line-number map');
  const out=[], missing=[];let quoted=false,data=false;
  const digit=c=>c>=48&&c<=57,space=c=>c===32||c===9;
  const referenceList=(index,multiple,preserveZero=false)=>{
    let i=index;
    for(;;){
      while(i<body.length&&space(body[i]))out.push(body[i++]);
      if(!digit(body[i])){
        if(multiple&&body[i]===44){out.push(body[i++]);continue;}
        return i;
      }
      const start=i;while(i<body.length&&digit(body[i]))i++;
      const old=Number(String.fromCharCode(...body.slice(start,i)));
      if(preserveZero&&old===0)out.push(...body.slice(start,i));
      else if(mapping.has(old))for(const ch of String(mapping.get(old)))out.push(ch.charCodeAt(0));
      else {out.push(...body.slice(start,i));missing.push(old);}
      if(!multiple) return i;
      while(i<body.length&&space(body[i]))out.push(body[i++]);
      if(body[i]!==44)return i;
      out.push(body[i++]);
    }
  };
  for(let i=0;i<body.length;){
    const c=body[i++];out.push(c);
    if(c===34){quoted=!quoted;continue;}
    if(quoted)continue;
    if(data){if(c===58)data=false;continue;}
    if(c===TOKENS.REMTK){out.push(...body.slice(i));break;}
    if(c===TOKENS.DATATK){data=true;continue;}
    if(extendedReferences&&(c===TOKENS.RESTOREK||c===TOKENS.RUNK||c===0xfb)){i=referenceList(i,false,c===0xfb);continue;}
    if(c===TOKENS.GOTOTK||c===TOKENS.GOSUTK){i=referenceList(i,true);continue;}
    if(c===TOKENS.THENTK||c===0xf0){i=referenceList(i,false);continue;}
    // Two-token GO TO form; whitespace is retained.
    if(c===TOKENS.GOTK){
      let j=i;while(j<body.length&&space(body[j]))j++;
      if(body[j]===TOKENS.TOTK){out.push(...body.slice(i,j+1));i=referenceList(j+1,true);}
    }
  }
  return {body:Uint8Array.from(out),missing};
}
