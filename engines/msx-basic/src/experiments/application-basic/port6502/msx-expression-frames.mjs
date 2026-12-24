// Explicit, resumable evaluation frames. This is not yet connected to the
// BASIC parser and does not implement MSX numeric semantics on its own.
// Operations: value {value}, evaluate {run}, await {arity?,create}, apply {arity,run}.
// Await sources implement poll(): boolean, result(): value and cancel().
export function createMsxExpressionFrames(operations) {
  if (!Array.isArray(operations)) throw new TypeError('Expected expression operations');
  const code=operations.map(op=>{
    if(!op || typeof op!=='object')throw new TypeError('Invalid expression operation');
    if(op.kind==='value')return {kind:'value',value:op.value};
    if(op.kind==='evaluate' && typeof op.run==='function')return {kind:'evaluate',run:op.run};
    if(op.kind==='await' && typeof op.create==='function' && (op.arity===undefined || (Number.isInteger(op.arity)&&op.arity>=0)))return {kind:'await',arity:op.arity??0,create:op.create};
    if(op.kind==='apply' && Number.isInteger(op.arity) && op.arity>=1 && typeof op.run==='function')return {kind:'apply',arity:op.arity,run:op.run};
    throw new TypeError('Invalid expression operation');
  });
  const stack=[];let pc=0,pending=null,status='running',failure;
  const synchronous=value=>{
    if(value && typeof value.then==='function')throw new TypeError('Expression operation must be synchronous');
    return value;
  };
  function resume() {
    if(status==='failed')throw failure;
    if(status==='cancelled')throw new Error('Expression continuation cancelled');
    if(status==='complete')return {done:true,value:stack[0]};
    try {
      while(pc<code.length) {
        const op=code[pc];
        if(op.kind==='value') {stack.push(op.value);pc++;continue;}
        if(op.kind==='evaluate') {const value=synchronous(op.run());stack.push(value);pc++;continue;}
        if(op.kind==='await') {
          if(!pending) {
            if(stack.length<op.arity)throw new Error('Expression operand stack underflow');
            const args=op.arity?stack.slice(stack.length-op.arity):[];
            pending=synchronous(op.create(...args));
            if(!pending || typeof pending.poll!=='function' || typeof pending.result!=='function' || typeof pending.cancel!=='function')throw new TypeError('Invalid expression wait source');
            if(op.arity)stack.splice(stack.length-op.arity,op.arity);
          }
          const ready=synchronous(pending.poll());
          if(ready===false)return {done:false};
          if(ready!==true)throw new TypeError('Expression wait source must return a boolean');
          stack.push(synchronous(pending.result()));pending=null;pc++;continue;
        }
        if(stack.length<op.arity)throw new Error('Expression operand stack underflow');
        const args=stack.slice(stack.length-op.arity);
        const value=synchronous(op.run(...args));
        stack.splice(stack.length-op.arity,op.arity,value);pc++;
      }
      if(stack.length!==1)throw new Error('Expression must produce one value');
      status='complete';return {done:true,value:stack[0]};
    } catch(error) {
      status='failed';failure=error;
      if(pending){try{pending.cancel();}catch{/* Preserve the original failure. */}pending=null;}
      throw error;
    }
  }
  function cancel() {
    if(status!=='running')return;
    status='cancelled';
    try { pending?.cancel(); } finally { pending=null;stack.length=0; }
  }
  return {resume,cancel};
}
