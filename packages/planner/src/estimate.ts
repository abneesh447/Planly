export type Observation={group:string;planned:number;actual:number};

/** Median pace relative to the original estimate, bounded to limit outliers. */
export function estimateMinutes(planned:number,group:string,samples:readonly Observation[]){
  const ratios=samples.filter(s=>s.group===group && Number.isSafeInteger(s.actual) && s.actual>0
    && Number.isSafeInteger(s.planned) && s.planned>0)
    .slice(-9).map(s=>s.actual/s.planned).sort((a,b)=>a-b);
  if(ratios.length<3)return planned;
  const middle=Math.floor(ratios.length/2);
  const median=ratios.length%2?ratios[middle]!:(ratios[middle-1]!+ratios[middle]!)/2;
  return Math.max(1,Math.round(planned*Math.min(2,Math.max(0.5,median))));
}
