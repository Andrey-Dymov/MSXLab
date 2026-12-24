// A token after CALL is an extension name or argument, not an independent
// statement. Keep the error-position hint separately from the candidate.
export function classifyDiagnostic(tokens, fault, offset, {extensionShorthand=false}={}) {
  if (extensionShorthand) return {statement:'CALL', nearError:null, location:'statement', suspected:'CALL'};
  if (!tokens.length) return {statement:'UNKNOWN', location:'statement'};
  const at=tokens.filter(token=>offset(token.at)<=fault).at(-1);
  return {statement:tokens[0].name, nearError:at?.name??null, location:'statement',
    suspected:tokens[0].name==='CALL' ? 'CALL' : (at?.name??tokens[0].name)};
}

// Conservative hints only: do not classify strings, comments or unrelated errors.
// inputLine is the current host input buffer, not an inferred source line.
export function classifySourceHint({stage,code,line,source,inputLine}) {
  if(code!=='SN') return null;
  if(stage==='load') {
    const match=/^\s*(\d{5})(?=\s|[^0-9]|$)/.exec(inputLine??'');
    const number=match?Number(match[1]):0;
    if(number>=64000&&number<=65529) return {statement:'UNKNOWN',location:'load',suspected:'HIGH_LINE_CANDIDATE',inputLineNumber:number};
    return null;
  }
  if(stage!=='run'||!Number.isInteger(line)||typeof source!=='string') return null;
  let body=null;
  for(const candidate of source.split(/\r\n|\n|\r/)) {
    const match=/^\s*(\d+)\s*(.*)$/.exec(candidate);
    if(match&&Number(match[1])===line)body=match[2];
  }
  const match=body&&/^(?:LET\s+)?[A-Za-z][A-Za-z0-9]*([!#])\s*=/.exec(body.trim());
  return match?{statement:'UNKNOWN',location:'statement',suspected:'TYPED_ASSIGNMENT_CANDIDATE',suffix:match[1]}:null;
}
