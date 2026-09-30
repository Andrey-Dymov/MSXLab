// DUAD AE19: byte, word, quoted-byte and reserved-storage typed ranges.
export function dataHex(value,width){let s=(value&(width===2?255:65535)).toString(16).toUpperCase().padStart(width,'0');return /^[A-F]/.test(s)?'0'+s+'H':s+'H';}
export function printableDataByte(value){return value>=0x20&&value!==0x7f&&value!==0xff;}
function symbolMap(symbols){
  const name=v=>String(typeof v==='string'?v:v.name).split(/[ \0]/)[0];
  if(symbols instanceof Map)return new Map(Array.from(symbols,([k,v])=>[k,name(v)]));
  if(Array.isArray(symbols))return new Map(symbols.map(x=>[x.address??x.start,name(x)]));
  return new Map(Object.entries(symbols??{}).map(([k,v])=>[Number(k),name(v)]));
}
function resolveType(type){const t=String(type).toUpperCase();return ({'1':1,'DB':1,'DATA DB':1,'BYTES':1,'2':2,'DW':2,'DATA DW':2,'WORDS':2,'3':3,'STRING':3,'MSG':3,'DATA MSG':3,'4':4,'DS':4,'DEFS':4,'RESERVE':4})[t]??Number(type);}
/** Inclusive end. type1=bytes,2=words,3=quoted bytes,4=reserve.
 * Offset is applied only for memory reads, not row logical addresses.
 * Default rows expose directive text; caller controls label-column composition.
 */
export function generateTypedRange(memory,{start,end,type,offset=0,symbols,sourceMode=true,limitEnd=0xffff,formatWord,formatByte}){
  type=resolveType(type);if(type!==1&&type!==2&&type!==3)type=4;
  const labels=symbolMap(symbols),rows=[],stop=Math.min(end,limitEnd),sep=sourceMode?'\t':' ';
  const read=a=>memory[(a+offset)&65535]&255;
  const byte=v=>formatByte?formatByte(v):dataHex(v,2);
  // B2E2 selects C=0: words are numeric even when a symbol exists for the value.
  const word=v=>dataHex(v,4);
  const readCString=a=>{let s='';for(let n=0;n<65536;n++){const b=memory[(a+n)&65535]&255;if(!b)break;s+=String.fromCharCode(b);}return s;};
  const prefixFor=name=>{
    if(!name)return sourceMode?'\t':'       ';
    if(sourceMode)return name+':\t';
    const pointer=memory[0xadea+name.length*2]|memory[0xadeb+name.length*2]<<8;
    return name+readCString(pointer);
  };
  const rawRow=(r,{name=r.label,duplicate=false,numericString=false}={})=>{
    const prefix=numericString?'       ':prefixFor(name);
    r.originalPrefix=prefix;r.originalText=prefix+(duplicate?'DEFB'+sep+'\t':'')+r.text;
    if(name&&name.length>=6&&!sourceMode)r.quirks=['screen-symbol-spacing-table-out-of-bounds'];
    if(duplicate)r.quirks=[...(r.quirks??[]),'initial-symbol-duplicates-DEFB'];
    if(numericString)r.quirks=[...(r.quirks??[]),'numeric-string-fallback-seven-spaces'];
    return r;
  };
  const row=(address,length,text,extra={})=>({address,bytes:Array.from({length:type===4?0:length},(_,i)=>read(address+i)),text,length,...(labels.has(address)?{label:labels.get(address)}:{}),...extra});
  let address=start,activeStringLabel=null,stringBufferContainsDirective=true;
  while(address<=stop){
    if(type===1){
      const count=(address<stop&&!labels.has(address+1))?2:1;
      rows.push(rawRow(row(address,count,'DEFB'+sep+Array.from({length:count},(_,i)=>byte(read(address+i))).join(',')),{duplicate:address===start&&labels.has(start)}));address+=count;
    }else if(type===2){
      const value=read(address)|(read(address+1)<<8);
      rows.push(rawRow(row(address,2,'DEFW'+sep+word(value))));address+=2;
      if(labels.has(address-1))rows.push({address:address-1,bytes:[],text:labels.get(address-1)+'\tEQU\t$-1',originalText:' EQU'+labels.get(address-1)+'\t$-1',originalPrefix:' EQU',length:0,equ:true,label:labels.get(address-1),quirks:['word-high-byte-EQU-inserts-name-after-EQU']});
    }else if(type===3){
      if(labels.has(address))activeStringLabel=labels.get(address);
      if(!printableDataByte(read(address))){rows.push(rawRow(row(address,1,'DEFB'+sep+byte(read(address))),{numericString:true}));address++;stringBufferContainsDirective=true;continue;}
      let count=1;while(count<4&&address+count<=stop&&!labels.has(address+count)&&printableDataByte(read(address+count)))count++;
      const text=Array.from({length:count},(_,i)=>String.fromCharCode(read(address+i))).join('').replaceAll("'","''");
      const r=rawRow(row(address,count,'DEFB'+sep+"'"+text+"'"),{name:activeStringLabel,duplicate:stringBufferContainsDirective&&labels.has(address)});
      if(activeStringLabel&&!labels.has(address))r.quirks=[...(r.quirks??[]),'stale-string-symbol-prefix'];
      rows.push(r);address+=count;stringBufferContainsDirective=count===4;if(count===4)activeStringLabel=null;
    }else{
      let boundary=stop+1;for(const key of labels.keys())if(key>address&&key<boundary)boundary=key;
      const count=boundary-address;rows.push(rawRow(row(address,count,'DEFS'+sep+word(count),{reserved:true,displayAddress:start})));address=boundary;
    }
  }
  return rows;
}
export function consumeTypedRange(memory,address,range,options={}){
  const rows=generateTypedRange(memory,{...options,...range,start:address});
  const consumed=rows.filter(r=>!r.equ).reduce((n,r)=>n+r.length,0);
  return {rows,nextAddress:address+consumed};
}
/** 894E returns the first five-byte typed record containing current logical address. */
export function findTypedRange(address,ranges){return ranges.find(r=>address>=r.start&&address<=r.end)??null;}
