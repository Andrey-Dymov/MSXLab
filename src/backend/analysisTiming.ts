/** Estimate one remaining duration from the mean of completed requests. */
export function analysisTimeEstimate(durations:number[],remaining:number,currentElapsed:number){
 if(!durations.length||remaining<=0)return null;
 const average=durations.reduce((a,b)=>a+b,0)/durations.length;
 const future=Math.max(0,remaining-1);
 // Keep a small estimate while an unusually long request is still in flight.
 return {remainingMs:Math.max(average*.25,average-currentElapsed)+future*average};
}
export function analysisTimeCaption(estimate:ReturnType<typeof analysisTimeEstimate>){
 if(!estimate)return '';
 const seconds=Math.max(1,Math.round(estimate.remainingMs/1000));
 return '~'+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
