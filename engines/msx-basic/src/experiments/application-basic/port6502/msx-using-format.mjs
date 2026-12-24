// Initial PRINT USING formatter: string fields and ordinary #/decimal fields.
// This uses JavaScript numeric rounding, not the original MSX decimal format.
import {parseUsingStringField,formatUsingStringField} from './msx-using-string-fields.mjs';

export class UsingDigitLimitError extends RangeError {}

export function parseUsingFormat(format) {
  if(typeof format!=='string')throw new TypeError('Expected format string');
  const parts=[];let literal='';
  const flush=()=>{if(literal){parts.push({kind:'literal',text:literal});literal='';}};
  for(let i=0;i<format.length;){
    const stringField=parseUsingStringField(format,i);
    if(stringField){flush();parts.push(stringField);i=stringField.next;continue;}
    const leadingPlus=format[i]==='+'&&(format[i+1]==='#'||(format[i+1]==='.'&&format[i+2]==='#')||format.slice(i+1,i+3)==='$$'||format.slice(i+1,i+3)==='**');
    const starFill=format[i+(leadingPlus?1:0)]==='*'&&format[i+(leadingPlus?2:1)]==='*';
    const currencyPair=format.slice(i+(leadingPlus?1:0),i+(leadingPlus?3:2))==='$$';
    const starCurrency=starFill&&format[i+(leadingPlus?3:2)]==='$';
    if(leadingPlus||starFill||currencyPair||format[i]==='#'||(format[i]==='.'&&format[i+1]==='#')){
      const start=i;if(leadingPlus)i++;if(starFill)i+=2;
      if(currencyPair)i+=2;else if(starCurrency)i++;
      const currency=currencyPair||starCurrency;
      let integerDigits=(starFill?2:0)+(currencyPair?2:starCurrency?1:0),grouping=false;
      while(format[i]==='#'||(format[i]===','&&(format[i+1]==='#'||(format[i+1]==='.'&&format[i+2]==='#')))){
        if(format[i]===',')grouping=true;else integerDigits++;
        i++;
      }
      let decimalDigits=0,decimal=false;
      if(format[i]==='.'&&(format[i+1]==='#'||integerDigits>0)){decimal=true;i++;const first=i;while(format[i]==='#')i++;decimalDigits=i-first;}
      let exponential=false;
      if(format.slice(i,i+4)==='^^^^'){
        exponential=true;i+=4;
        if(format[i]==='^'||integerDigits===0)return null;
      }
      let trailingSign='',literalSign='';if(format[i]==='+'||format[i]==='-'){if(leadingPlus)literalSign=format[i++];else trailingSign=format[i++];}
      if(exponential && integerDigits-(leadingPlus||trailingSign?0:1)+decimalDigits<1)return null;
      if(integerDigits+decimalDigits>24)throw new UsingDigitLimitError('PRINT USING: больше 24 цифровых позиций');
      flush();parts.push({kind:'number',width:i-start-(literalSign?1:0),integerDigits,decimalDigits,decimal,leadingPlus,trailingSign,starFill,grouping,exponential,currency});if(literalSign)literal+=literalSign;continue;
    }
    // On the checked MSX1 format, underscore is literal even before '#'.
    if(format[i]==='_'){literal+='_';i++;continue;}
    if('\\*+$-^'.includes(format[i]))return null;
    literal+=format[i++];
  }
  flush();return parts.some(part=>part.kind!=='literal')?parts:null;
}

export function formatUsingNumberField(field,value) {
  if(field?.kind!=='number'||typeof value!=='number'||!Number.isFinite(value))throw new TypeError('Expected finite numeric USING value');
  if(!field.exponential&&Math.abs(value)>=1e21)throw new RangeError('PRINT USING: большие числа пока не поддерживаются');
  let digits;
  if(field.exponential){
    const before=field.integerDigits-(field.leadingPlus||field.trailingSign?0:1);
    const significant=before+field.decimalDigits;
    if(before<0||significant<1)throw new RangeError('PRINT USING: недостаточно позиций мантиссы');
    const [mantissa,exponentText]=Math.abs(value).toExponential(significant-1).split('e');
    const significantDigits=mantissa.replace('.','');
    const exponent=value===0?0:Number(exponentText)-(before-1);
    if(Math.abs(exponent)>99)throw new RangeError('PRINT USING: слишком большой показатель степени');
    digits=significantDigits.slice(0,before)+(field.decimal?'.'+significantDigits.slice(before):'')+'E'+(exponent<0?'-':'+')+String(Math.abs(exponent)).padStart(2,'0');
  }else {
    digits=Math.abs(value).toFixed(field.decimalDigits);
    if(field.decimal&&field.decimalDigits===0)digits+='.';
  }
  if(field.decimal && field.integerDigits===0 && digits.startsWith('0.'))digits=digits.slice(1);
  if(field.grouping&&!field.exponential){
    const [whole,fraction]=digits.split('.');
    digits=whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction===undefined?'':'.'+fraction);
  }
  if(field.currency)digits='$'+digits;
  const negative=value<0;
  let result;
  if(field.leadingPlus)result=(negative?'-':'+')+digits;
  else if(field.trailingSign)result=digits+(negative?'-':field.trailingSign==='+'?'+':' ');
  else result=(negative?'-':'')+digits;
  return result.length>field.width?'%'+result:result.padStart(field.width,field.starFill?'*':' ');
}

export function formatUsingValues(parts,values) {
  if(!Array.isArray(parts)||!parts.some(part=>part.kind!=='literal')||!Array.isArray(values))throw new TypeError('Expected USING format and values');
  const out=[];let used=0;
  while(used<values.length){
    const before=used;
    for(const part of parts){
      if(part.kind==='literal'){for(const ch of part.text){const c=ch.charCodeAt(0);if(c>255)throw new RangeError('Format character outside BASIC byte range');out.push(c);}continue;}
      if(used===values.length)break;
      if(part.kind==='number')for(const ch of formatUsingNumberField(part,values[used++]))out.push(ch.charCodeAt(0));
      else out.push(...formatUsingStringField(part,values[used++]));
    }
    if(used===before)throw new Error('USING format did not consume a value');
  }
  return Uint8Array.from(out);
}
