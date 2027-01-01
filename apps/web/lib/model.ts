import type {MetricEvent} from "../../../packages/planner/src/metrics.ts";
import { buildPlan, studyDateAt } from "../../../packages/planner/src/index.ts";

export function shift(date:string, n:number) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
export function studyDay() {
  return studyDateAt(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
}
export function label(day:string) {
  return new Date(day).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
}
export type Session = {
  id:string; title:string; stuck?:boolean; pinned?:boolean; notBefore?:string; original?:number; group?:string; date:string; minutes:number; remaining:number; reason:string; hint:string;
};
export type Day = {
  metrics?:MetricEvent[];
  date:string; active?:string; spent:number; budget:number; reserved:number; sessions:Session[];
  samples?:{group:string;planned:number;actual:number}[];
  deferred?:Session[];
  standard?:number; hours?:Record<string,number>; shortfall?:number; lateIds?:string[];
  goal:string; completed:number; total:number; deadline:string; forecast:string|null;
  history:{date:string; count:number}[];
};
export function demo(date:string):Day {
  const deadline = shift(date, 3);
  const plan = buildPlan({
    studyDate:date, timeZone:"UTC", availability:{},
    calendar:{weekdayMinutes:90,weekendMinutes:90,through:deadline},
    goals:[{id:"dsa",title:"Arrays and search",deadline,priority:"high"}],
    tasks:[
      {id:"pairs",title:"Two Sum II",goalId:"dsa",totalUnits:1,minutesPerUnit:25,skipCount:2},
      {id:"bounds",title:"Find the first occurrence",goalId:"dsa",totalUnits:1,minutesPerUnit:20},
      {id:"merge",title:"Merge sorted arrays",goalId:"dsa",totalUnits:1,minutesPerUnit:20},
      {id:"window",title:"Maximum sum subarray",goalId:"dsa",totalUnits:1,minutesPerUnit:30}
    ],
    progress:[], dueReviews:[{taskId:"search",due:date,minutes:10}]
  });
  const data:Record<string,[string,string]> = {
    pairs:["Two Sum II","Trace the left and right pointers on [2, 4, 7, 9] with target 11."],
    bounds:["Find the first occurrence","Trace the search on [1, 2, 2, 3] with target 2."],
    merge:["Merge sorted arrays","Merge [1, 4] and [2, 3] on paper first."],
    window:["Maximum sum subarray","List the sums of all subarrays of [2, −1, 3]."]
  };
  return {date, spent:0, budget:90, reserved:10, goal:"Arrays and search",completed:6,total:10,
    deadline, forecast:plan.forecasts[0].expectedFinish,
    history:[1,0,1,1,0,1,0,1,1,0].map((count,i)=>({date:shift(date,i-9),count})),
    sessions:plan.allocations.map(a=>({id:a.taskId,title:data[a.taskId][0],hint:data[a.taskId][1],
      date:a.date,minutes:a.minutes,remaining:a.minutes,
      reason:a.taskId===plan.firstTask?.taskId ? plan.firstTask.reason : "Practice for "+label(deadline)}))
  };
}
