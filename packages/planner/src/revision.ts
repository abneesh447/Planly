import {assertStudyDate} from "./utils/date.ts";
export type Rating="got"|"partial"|"missed";

/** Use the student's local study date and calendar days, independent of DST. */
export function nextReview(date:string,rating:Rating,previousInterval=0){
  assertStudyDate(date);
  if(!Number.isSafeInteger(previousInterval)||previousInterval<0) throw new RangeError("Invalid prior interval");
  if(!["got","partial","missed"].includes(rating)) throw new RangeError("Unknown rating");
  // A miss restarts the sequence. Partial recall steps back one interval.
  const steps=[1,3,7,14,30];
  const prior=steps.filter(n=>n<previousInterval);
  const interval=rating==="missed"?1:rating==="partial"?(prior.at(-1)??1)
    :(steps.find(n=>n>previousInterval&&n>=3)??30);
  const due=new Date(date);
  due.setUTCDate(due.getUTCDate()+interval);
  return {due:due.toISOString().slice(0,10),interval};
}
