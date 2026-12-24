// RENUM preflight for the hosted interpreter. This never commits an image.
import {parseRenumParameters} from './msx-renum-plan.mjs';
import {snapshotRenumProgram} from './msx-renum-snapshot.mjs';
import {buildRenumCandidate} from './msx-renum-candidate.mjs';

export function stageRenumFromState(state,parameters='',{extendedReferences=false}={}) {
  const {MEM,B}=state??{};
  if(!(MEM instanceof Uint8Array)||MEM.length!==65536||!B)throw new TypeError('Expected BASIC interpreter state');
  const {TXTTAB,VARTAB,ARYTAB,STREND,FRETOP,MEMSIZ}=B;
  if(![TXTTAB,VARTAB,ARYTAB,STREND,FRETOP,MEMSIZ].every(Number.isInteger)||TXTTAB<0||TXTTAB+2>VARTAB||VARTAB>ARYTAB||ARYTAB>STREND||STREND>FRETOP||FRETOP>MEMSIZ||MEMSIZ>65535)throw new RangeError('Invalid BASIC memory layout');
  const reserve=state.msxStringCapacity??0;
  if(!Number.isInteger(reserve)||reserve<0||reserve>MEMSIZ)throw new RangeError('Invalid BASIC string area');
  const ceiling=Math.min(FRETOP,MEMSIZ-reserve);
  if(ceiling<=TXTTAB)throw new RangeError('Insufficient memory for RENUM');
  const sourceImage=MEM.slice(TXTTAB,VARTAB);
  const lines=snapshotRenumProgram(MEM,TXTTAB,VARTAB);
  const candidate=buildRenumCandidate(lines,parseRenumParameters(parameters),{startAddress:TXTTAB,maxEndAddress:ceiling-1,extendedReferences});
  // The reference analyzer and commit/rollback are not complete; never mark
  // this candidate as safe to apply solely because its blockers list is empty.
  return {...candidate,sourceImage,sourceStart:TXTTAB,sourceEnd:VARTAB,safeToCommit:false};
}
