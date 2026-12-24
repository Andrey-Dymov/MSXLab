// ERASE releases named array blocks; scalar variables and the string heap stay intact.
export function tryMsxErase(state, services) {
  if (!services?.IS_MSX || state.A!==69) return false;
  const {MEM,B}=state, at=offset=>MEM[(B.TXTPTR+offset)&65535];
  if (at(1)!==82 || at(2)!==65 || at(3)!==83 || at(4)!==69) return false;
  for(let i=0;i<5;i++) services.CHRGET();
  const current=()=>services.CHRGOT();
  const isName=c=>(c>=65&&c<=90)||(c>=48&&c<=57);
  for (;;) {
    let c=current();if(c<65||c>90) services.SNERR();
    let first=c, second=0;services.CHRGET();c=current();
    if(isName(c)) {second=c;services.CHRGET();while(isName(current()))services.CHRGET();}
    if(current()===37) {first|=128;services.CHRGET();}
    else if(current()===36) {second|=128;services.CHRGET();}
    else if(state.msxDefaultString?.[first-65]) second|=128;
    else if(state.msxDefaultInteger?.[first-65]) first|=128;
    if(current()!==44) services.expr_require_end();
    let found=0;
    for(let p=B.ARYTAB;p<B.STREND;) {
      const size=state.rd16((p+2)&65535);
      if(size<5 || p+size>B.STREND) services.OMERR();
      if(MEM[p]===first && MEM[(p+1)&65535]===second) {found=p;break;}
      p+=size;
    }
    if(!found) services.FCERR();
    const size=state.rd16((found+2)&65535), oldEnd=B.STREND;
    services.io_field_forget_range?.(found,found+size);
    services.io_field_move?.(found+size,oldEnd,-size);
    MEM.copyWithin(found,found+size,oldEnd);MEM.fill(0,oldEnd-size,oldEnd);B.STREND=oldEnd-size;
    if(current()!==44) return true;
    services.CHRGET();
  }
}
