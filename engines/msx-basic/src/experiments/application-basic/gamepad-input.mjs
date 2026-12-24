// Standard Gamepad API mapping: first two slots correspond to MSX ports.
// Devices without the standard mapping are left untouched rather than guessed.
function gamepad(navigatorObject, port) {
  try {
    const pad=navigatorObject?.getGamepads?.()?.[port-1];
    return pad?.connected && pad.mapping==='standard' ? pad : null;
  } catch { return null; }
}
const button=(pad,index)=>!!pad?.buttons?.[index]?.pressed;
export function gamepadStick(navigatorObject,port) {
  if(port!==1 && port!==2)return 0;
  const pad=gamepad(navigatorObject,port);if(!pad)return 0;
  const x=(button(pad,15)||pad.axes?.[0]>0.5?1:0)-(button(pad,14)||pad.axes?.[0]<-0.5?1:0);
  const y=(button(pad,13)||pad.axes?.[1]>0.5?1:0)-(button(pad,12)||pad.axes?.[1]<-0.5?1:0);
  return ({'0,0':0,'0,-1':1,'1,-1':2,'1,0':3,'1,1':4,'0,1':5,'-1,1':6,'-1,0':7,'-1,-1':8})[`${x},${y}`];
}
export function gamepadTrigger(navigatorObject,index) {
  if(index<1||index>4||!Number.isInteger(index))return false;
  return button(gamepad(navigatorObject,(index-1)%2+1),index<=2?0:1);
}
export function createGamepadTriggerEvents(navigatorObject) {
  const previous=[false,false,false,false,false];
  return () => {
    const events=[];
    for(let index=1;index<=4;index++) {
      const down=gamepadTrigger(navigatorObject,index);
      if(down&&!previous[index])events.push({kind:'strig',index});
      previous[index]=down;
    }
    return events;
  };
}
